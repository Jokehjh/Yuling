const ir = (i) => i.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
function il(i, t) {
  const e = i.map((n, r) => ({ key: ir(n.text), g: n, k: r })).filter((n) => n.key);
  for (let n = 0; n < e.length; n++)
    for (let r = 1; r <= 6 && n + 2 * r <= e.length; r++) {
      let s = r;
      for (; n + s < e.length && e[n + s].key === e[n + s % r].key && e[n + s].g.onset - e[n + s - 1].g.end < 820; )
        s++;
      const a = Math.floor(s / r);
      if (a < 2) continue;
      const o = e[n].g, c = e[n + a * r - 1].g;
      if (r === 1 && a === 2 && o.onset === c.onset && e[n].key.length === 1 && !/[啊啦哈嘿哦哒哇喵咚]/u.test(o.text))
        continue;
      const l = Math.min(t, e[n + a * r]?.g.onset ?? 1 / 0, c.end), u = c.onset === o.onset && l - o.onset >= a * 80, f = o.onset;
      for (let d = 0; d < a; d++) {
        const p = { group: e[n].k, beat: d, count: a }, _ = e[n + r * d].k, y = e[n + r * (d + 1)]?.k ?? i.length;
        for (let g = _; g < y; g++) {
          const m = i[g];
          m.repeat = p, u && (m.onset = f + (l - f) * d / a, m.end = f + (l - f) * (d + 1) / a, m.time = m.onset + Math.min(42, (g - _) * 18));
        }
      }
      n += a * r - 1;
      break;
    }
}
function Zl(i, t, e, n) {
  const r = [], s = [];
  let a = "";
  for (const p of i) {
    let _ = s.at(-1);
    (!_ || _.mark.start !== p.onset || _.mark.repeat !== p.repeat) && (_ = {
      mark: { start: p.onset, end: p.end, repeat: p.repeat, key: !1, held: !1, explicit: !1 },
      text: "",
      timed: !1,
      units: 0,
      offset: a.length
    }, s.push(_)), _.text += p.text, ir(p.text) && (a += ir(p.text), _.units++, _.timed ||= p.timed, _.mark.end = Math.max(_.mark.end, p.end)), r.push(_.mark);
  }
  const o = t.split(/[,，、;；|\n]+/).map(ir).filter(Boolean), c = ir(e), l = s.filter((p) => p.timed && p.units).map((p) => (p.mark.end - p.mark.start) / p.units).sort((p, _) => p - _), u = Math.min(520, l[Math.floor((l.length - 1) / 2)] ?? 350);
  let f, d = 1.48;
  for (const [p, _] of s.entries()) {
    const { mark: y } = _;
    if (!_.units) continue;
    const g = s[p + 1]?.mark.start ?? n;
    y.end = Math.max(y.start + 65, Math.min(y.end, g, n));
    const m = y.end - y.start, b = m / _.units, T = ir(_.text), E = p ? y.start - s[p - 1].mark.end : 0, h = /[！!？?]/.test(_.text);
    if (y.held = _.timed && m >= 840 && b >= Math.max(398, u * 1.08), y.explicit = o.some((x) => {
      const A = a.indexOf(x, Math.max(0, _.offset - x.length + 1));
      return A >= 0 && A < _.offset + T.length;
    }), y.explicit) {
      y.key = !0;
      continue;
    }
    if (y.repeat || y.held || /^(的|了|着|和|与|得|地|是|在|the|a|of|to|and|は|の|が)$/.test(T)) continue;
    const v = (h ? 1.2 : 0) + (T.length >= 2 && c.includes(T) ? 1.32 : 0) + (_.timed ? Math.min(1.42, b / Math.max(130, u) * 0.68) : 0.26) + (E >= 135 ? 0.6 : 0) + (g < 1 / 0 && g - y.end >= 145 ? 0.36 : 0) + (T.length > 1 ? 0.27 : 0);
    v > d && (f = y, d = v);
  }
  return f && !r.some((p) => p.explicit) && (f.key = !0), r;
}
const Bt = (i) => Math.max(0, Math.min(1, i)), fn = (i, t, e) => i + (t - i) * e;
function pt(i) {
  const t = Bt(i);
  return t * t * t * (10 + t * (-15 + 6 * t));
}
function Jl(i) {
  const t = [], e = (r, s) => ({
    text: i.title.trim() || "♫",
    translation: i.artist,
    timeMs: r,
    durationMs: s,
    words: []
  }), n = i.lines.filter((r) => r.text.trim() && Number.isFinite(r.timeMs)).sort((r, s) => r.timeMs - s.timeMs);
  (!n.length || n[0].timeMs > 1700) && t.push(e(0, n[0]?.timeMs || i.durationMs || 5e3));
  for (const r of n) {
    const s = t.at(-1);
    if (s && r.timeMs - s.timeMs < 80) {
      t[t.length - 1] = {
        ...s,
        text: s.text + "  " + r.text,
        translation: [s.translation, r.translation].filter(Boolean).join("  "),
        words: [...s.words, ...r.words]
      };
      continue;
    }
    const a = s?.words.at(-1), o = s && (a && a.endMs > s.timeMs ? a.endMs : s.timeMs + s.durationMs);
    s && o && s.durationMs > 0 && r.timeMs - o > 5500 && t.push(e(o + 400, r.timeMs - o - 400)), t.push(r);
  }
  return t;
}
const Ql = new Intl.Segmenter(void 0, { granularity: "grapheme" }), Fs = (i) => Array.from(Ql.segment(i), (t) => t.segment), $o = new RegExp("^(?:[\\p{Script=Latin}\\p{N}'’\\-]\\p{M}*)+$", "u");
function jl(i) {
  const t = Fs(i.text.trim()), e = i.words.flatMap((c) => {
    const l = Fs(c.text).filter((f) => f.trim()), u = Math.max(1, c.endMs - c.startMs);
    return l.map((f, d) => ({
      c: f,
      time: c.startMs + u * d / l.length,
      onset: c.startMs,
      end: c.endMs
    }));
  }), n = Math.max(200, i.durationMs || 3e3), r = [];
  let s = 0, a = 0, o = !1;
  return t.forEach((c, l) => {
    const u = s;
    if (s += c.length, !c.trim()) {
      o = !0;
      return;
    }
    const f = e.slice(a, a + 4).findIndex((y) => y.c === c), d = f < 0 ? i.timeMs + n * l / t.length : e[a + f].time, p = f < 0 ? null : e[a + f];
    f >= 0 && (a += f + 1);
    const _ = r.at(-1);
    _ && !o && $o.test(c) && $o.test(_.text) ? (_.text += c, _.end = Math.max(_.end, p?.end ?? d)) : r.push({
      text: c,
      time: d,
      gap: o,
      onset: p?.onset ?? d,
      end: p?.end ?? d,
      timed: !!p,
      offset: u
    }), o = !1;
  }), r;
}
const rl = new Intl.Segmenter("zh", { granularity: "word" }), Co = /* @__PURE__ */ new WeakMap();
function Os(i) {
  const t = Co.get(i);
  if (t) return t;
  const e = jl(i), n = [...rl.segment(i.text.trim())], r = i.words.length >= 3 && i.words.every(
    (l, u, f) => Fs(l.text).length === 1 && Math.abs(l.startMs - (i.timeMs + i.durationMs * u / f.length)) < 2
  ), s = !i.words.length || r;
  let a = 0;
  const o = Math.max(
    150,
    Math.min(i.durationMs || 3e3, s ? Math.min(6500, 850 + e.length * 325) : 1 / 0)
  ), c = e.map((l, u) => {
    for (; a + 1 < n.length && n[a + 1].index <= l.offset; ) a++;
    const f = /^[\p{P}]+$/u.test(l.text), d = s ? i.timeMs + o * 0.81 * n[a].index / Math.max(1, i.text.trim().length) : l.onset;
    return f && u > 0 ? l.onset = e[u - 1].onset : l.onset = d, { ...l, timed: l.timed && !s, end: s ? 0 : l.end };
  });
  for (let l = 0; l < c.length; ) {
    let u = l + 1;
    for (; u < c.length && c[u].onset === c[l].onset; ) u++;
    const f = c[u]?.onset ?? i.timeMs + o;
    for (let d = l; d < u; d++) {
      const p = c[d];
      p.end <= p.onset && (p.end = Math.max(p.onset + 90, f)), p.time = p.onset + Math.min(48, (d - l) * 19);
    }
    l = u;
  }
  return il(c, i.timeMs + o), c;
}
function tu(i, t, e, n, r) {
  const s = Math.min(t, i.timeMs + (i.durationMs || 3e3)), a = 940;
  if (n <= 0 || s - i.timeMs < a * 2) return [i];
  let o = 2166136261;
  for (const g of e + "|" + i.timeMs + "|" + i.text) o = Math.imul(o ^ g.charCodeAt(0), 16777619);
  const c = () => ((o = Math.imul(o, 1664525) + 1013904223) >>> 0) / 4294967296;
  if (c() >= n) return [i];
  const l = i.text.trim(), u = Os(i), f = new Set(Array.from(rl.segment(l), (g) => g.index)), d = u.map((g, m) => ({ k: m, time: g.onset, offset: g.offset })).filter(
    ({ k: g, time: m }) => g > 0 && m > u[g - 1].onset && m < s && !(u[g].repeat && u[g].repeat?.group === u[g - 1].repeat?.group)
  ), p = Math.min(r, d.length + 1, Math.floor((s - i.timeMs) / a));
  if (p < 2) return [i];
  const _ = 2 + Math.floor(c() * (p - 1)), y = [{ k: 0, time: i.timeMs, offset: 0 }];
  for (let g = 1; g < _; g++) {
    const m = y.at(-1), b = m.time + (s - m.time) / (_ - g + 1);
    let T, E = 1 / 0;
    for (const h of d) {
      if (h.time - m.time < a || s - h.time < a || h.k <= m.k) continue;
      const v = l.slice(m.offset, h.offset).trim(), x = l.slice(h.offset).trim();
      if (!/[\p{L}\p{N}]/u.test(v) || !/[\p{L}\p{N}]/u.test(x)) continue;
      const A = Math.max(0, h.time - u[h.k - 1].end), M = Math.abs(h.time - b) + c() * 135 - (f.has(h.offset) ? 240 : 0) - Math.min(280, A) - (/[，,。.!！?？、；;]$/u.test(v) ? 350 : 0) + (v.length === 1 || x.length === 1 ? 390 : 0);
      M < E && (T = h, E = M);
    }
    if (!T) break;
    y.push(T);
  }
  return y.length < 2 ? [i] : y.map((g, m) => {
    const b = y[m + 1] ?? { k: u.length, time: s, offset: l.length }, T = u.slice(g.k, b.k), E = {
      ...i,
      timeMs: g.time,
      durationMs: b.time - g.time,
      text: l.slice(g.offset, b.offset).trim(),
      words: T.map((h) => ({ text: h.text, startMs: h.onset, endMs: h.end, spaceBefore: h.gap }))
    };
    return Co.set(E, T), E;
  });
}
function eu(i, t = 0, e = 3) {
  const n = [];
  let r = "", s = -1 / 0;
  for (const o of Jl(i)) {
    const c = n.at(-1), l = o.text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), u = l.length > 0 && l.length <= 6 && l === r && o.timeMs - s < 1350;
    if (r = l, s = o.timeMs, c && (o.timeMs - c.timeMs < 870 || u && o.timeMs - c.timeMs < 3420) && c.text.length + o.text.length < 58) {
      const f = Os(c), d = Os(o), p = [
        ...f.map((_) => ({ ..._ })),
        ...d.map((_, y) => ({ ..._, gap: !y || _.gap, offset: _.offset + c.text.trim().length + 2 }))
      ];
      il(p, o.timeMs + o.durationMs), n[n.length - 1] = {
        ...c,
        text: c.text.trim() + "  " + o.text.trim(),
        words: p.map((_) => ({ text: _.text, startMs: _.onset, endMs: _.end, spaceBefore: _.gap })),
        translation: [c.translation, o.translation].filter(Boolean).join("  "),
        durationMs: o.timeMs - c.timeMs + o.durationMs
      }, Co.set(n[n.length - 1], p);
    } else n.push(o);
  }
  if (!t) return n;
  const a = new Set(i.lines.map((o) => o.timeMs));
  return n.flatMap(
    (o, c) => a.has(o.timeMs) ? tu(o, n[c + 1]?.timeMs ?? 1 / 0, i.trackKey, t, e) : [o]
  );
}
function nu(i, t, e, n, r = 0.8) {
  let s = 0, a = i.length;
  for (; s + 1 < a; ) {
    const u = s + a >> 1;
    i[u].timeMs <= t ? s = u : a = u;
  }
  let o = s, c = 0;
  for (let u = s; u >= 1; u--) {
    const f = t - i[u].timeMs;
    if (f > 3700) break;
    o += l(u, f) - 1;
  }
  for (let u = s + 1; u < i.length; u++) {
    const f = t - i[u].timeMs;
    if (f < -3700) break;
    o += l(u, f);
  }
  function l(u, f) {
    const d = Math.min(i[u].timeMs - i[u - 1].timeMs, (i[u + 1]?.timeMs ?? 1 / 0) - i[u].timeMs), p = n?.[u - 1]?.deep, _ = n?.[u - 1]?.drop, y = n?.[u - 1]?.float, g = Math.max(
      420,
      Math.min(
        d * (_ ? 0.56 : y ? 0.63 : p ? 0.595 : 0.54),
        e * (_ ? 0.97 : y ? 0.94 : p ? 0.84 / r : 0.56)
      )
    ), m = p || y || _ ? i[u - 1].words.at(-1) : null, b = m ? Bt((m.startMs - i[u].timeMs + 520) / 360) : 0, T = Math.max(335, g * (1 - 0.52 * b)), E = _ ? Math.min(d * 0.31, T * (0.56 - 0.34 * b)) : Math.min(y ? 172 : p ? 148 : 96, T * 0.17) - b * T * 0.18;
    if (u === s && d > 460) {
      const v = (_ ? 0.74 : 0.91) * T - E, x = Math.min(920, 535 + 0.39 * T, 0.92 * d - v);
      if (f < v) c = pt(_ ? f / v : (f + E - 0.21 * T) / (0.7 * T));
      else if (f < v + x) {
        const A = (f - v) / x, M = A * 5.25;
        c = Math.exp(-0.74 * M) * (Math.cos(M) + 0.74 * Math.sin(M)) * (1 - pt((A - 0.56) / 0.44));
      }
      c *= pt((x - 145) / 255) * (0.55 + 0.45 * pt((d - 840) / 930));
    }
    const h = Math.max(T, Math.min(3400, d * 1.13));
    if (_) {
      const v = Bt(0.5 + (f + E) / (T * 2));
      return 0.9 * v * v * (3 - 2 * v) + 0.1 * pt(0.5 + (f + E) / (h * 2));
    }
    return 0.85 * pt(0.5 + (f + E) / (T * 2)) + 0.15 * pt(0.5 + (f + E) / (h * 2));
  }
  return { position: Math.max(0, Math.min(i.length - 1, o)), active: s, settling: c };
}
function iu(i, t, e, n) {
  const r = e - i[t].timeMs, s = i[t + 1]?.timeMs ?? 1 / 0, a = Math.min(n * 0.73, t ? (i[t].timeMs - i[t - 1].timeMs) * 0.83 : 500), o = s - i[t].timeMs;
  return {
    enter: Bt(t === 0 ? 0.81 + Math.max(0, e) / 510 : (r + a) / (a * 1.27)),
    detail: Bt(r / Math.min(1900, o * 0.78)),
    exit: Bt((e - s + 130) / Math.min(1210, n * 1.08))
  };
}
function ru(i, t) {
  let e = 0, n = 0, r = 0, s = 0;
  for (const o of i) {
    const c = pt(0.5 + (t + 70 - o.onset) / 1180) - pt(0.5 + (t + 70 - o.end) / 1180);
    c <= 0 || (r += c, e += o.x * c, n += o.y * c, s += c * pt((o.end - o.onset - 350) / 620) * pt((t - o.onset + 140) / 780));
  }
  const a = Math.sqrt(0.55 + r * r);
  return { x: e / a, y: n / a, sustain: s / a };
}
function su(i, t, e) {
  let n = 0, r = 0, s = 0, a = 0, o = 0, c = 0, l = 0, u = 0;
  for (const { x: d, y: p, mark: _ } of i) {
    const { held: y, repeat: g, key: m } = _, b = t - _.start, T = _.end - _.start, E = y ? T : Math.min(g ? 400 : 640, Math.max(240, T));
    if (b <= -235 || b >= E + 600) continue;
    const h = pt((b + 235) / 530) * (1 - pt((b - E + 135) / 635)), v = pt((b + 160) / 515) * (1 - pt((b - E + 85) / 685)), x = Math.PI * pt((b + 180) / (E + 530));
    l += h, u += v, n += d * h * (g ? 0.115 : 0.17), r += p * h * 0.21, c += v * (y ? 74 : m ? 120 : 52), o += h * (g ? g.beat % 2 ? -0.028 : 0.028 : 0.036 * Math.sin(x)), a += h * (y ? 0.068 * Math.sin(x) : g ? 0.044 * Math.sin(x) : -0.028), s += h * (y ? 0.112 * Math.cos(x) : m ? 0.072 * (e % 2 ? 1 : -1) : 0);
  }
  const f = (1 + l ** 4) ** -0.25;
  return {
    x: n * f,
    y: r * f,
    yaw: s * f,
    pitch: a * f,
    roll: o * f,
    zoom: c * (1 + u ** 4) ** -0.25,
    strength: l * f
  };
}
const sl = ["自动编排", "贴字滑轨", "跳糖接力", "环绕侧拍", "呼吸推拉"], { sin: mi, cos: js, PI: ki, tanh: qn } = Math;
function au(i, t, e) {
  const n = Math.hypot((t.x - i.x) / e, (t.y - i.y) / 1e3), r = i.row !== t.row || t.x - i.x < -e * 0.17, s = Bt((t.onset - i.onset) / 500), a = 490 + 470 * Bt(n * 1.35) + (r ? 185 + 195 * s : 0), o = r ? 390 + 158 * s : 265;
  return { duration: a, hopTime: o, turn: r, dx: (t.x - i.x) / e, dy: (t.y - i.y) / 1e3 };
}
function ou(i, t, e, n, r) {
  const s = [...i].sort((y, g) => y.onset - g.onset), a = s.slice(1).map((y, g) => au(s[g], y, t)), o = s.map((y, g) => {
    const m = a[g - 1], b = a[g], T = s[g + 1], E = T ? Math.min(T.onset, Math.max(y.onset + 100, y.end) + 340) : y.end + 118, h = Math.max(265, m?.hopTime ?? 0, b?.hopTime ?? 0), v = Math.max(120, y.end - y.onset), x = Math.max(m?.duration ?? 0, b?.duration ?? 0, 560), A = Bt((E - y.onset - 110) / 400), M = Math.min(y.span * 0.34, t * 0.185) * pt((v - 300) / 650), S = Bt(y.span / t);
    return { a: y, stop: E, duration: v, window: x, hopTime: h, pace: A, travel: M, size: S, lead: 42 + 55 * A };
  }), c = n === 2, l = n === 3, u = n === 4, f = s[0]?.onset ?? 0, d = Math.max(620, (s.at(-1)?.end ?? 0) - f);
  function p(y) {
    let g = 0, m = 0, b = 0, T = 0, E = 0, h = 0, v = 0;
    const x = pt((y - f + 200) / (d + 400)), A = r * (2 * x - 1);
    for (const { a: D, stop: N, duration: F, window: $, pace: U, travel: z, size: G, lead: B } of o) {
      const X = y - D.onset, q = pt(0.5 + (X + B) / $) - pt(0.5 + (y - N + B) / $);
      if (q <= 0) continue;
      const xt = pt((X + 130) / (F + 290)), Et = mi(ki * xt), J = D.held || F > 840, et = J ? r * js(ki * xt) : 0, gt = z * (xt * 2 - 1), Nt = D.x + gt * js(D.angle), it = D.y + gt * mi(D.angle), _t = qn(D.depth / 180), vt = (1 - 0.64 * G) * (0.69 + 0.31 * U);
      m += q * (Nt * (n === 1 ? 0.56 : l ? 0.42 : 0.47) + t * (0.032 * et + (l ? 0.048 : 0.017) * A)), b += q * (it * (c ? 0.58 : 0.49) + (J ? 36 * Et : 0) + (l ? r * 39 * mi(ki * x) : 0)), h += q * (Nt / t * 0.22 + (l ? 0.29 : 0.091) * A + 0.113 * et), v += q * (it * 32e-5 + (l ? 0.141 * r * mi(2 * ki * x) : 0.041 * _t) + (J ? 0.064 * Et : 0)), E += q * (0.26 * D.angle + (l ? 0.109 : 0.039) * A + 0.034 * et);
      const L = pt((X + 82) / (F * 0.7 + 250)) * (1 - pt((X - F + 100) / 520));
      T += q * (vt * ((u ? 84 : 69) + (u ? 109 : 38) * L) + _t * 24 + (J ? 29 * Et : 0)), g += q;
    }
    const M = (0.22 + g ** 4) ** -0.25, S = g * M;
    m *= M, b *= M, T *= M, E *= M, h *= M, v *= M;
    let R = 0, P = 0, O = 0;
    for (const [D, N] of a.entries()) {
      const F = y - s[D + 1].onset, $ = Bt(0.5 + (F + 76) / N.duration);
      if ($ <= 0 || $ >= 1) continue;
      const U = mi(ki * $) ** 2, z = Bt(Math.hypot(N.dx, N.dy) * 3.4);
      R += U * z * (N.turn ? 72 : c ? 51 : 16), P += U * qn(N.dx * 4) * (c ? 0.083 : 0.045), O += U * (N.turn ? 136 : (u ? 79 : 37) * z);
    }
    return {
      strength: S,
      x: t * 0.26 * qn(m / (t * 0.26)),
      y: 211 * qn((b + S * 93 * qn(R / 93)) / 211),
      zoom: T - S * 141 * qn(O / 141),
      yaw: h,
      pitch: v,
      roll: E + S * 0.098 * qn(P / 0.098)
    };
  }
  function _(y) {
    let g = 0, m = 0, b = 0, T = 0;
    for (const { a: v, stop: x, duration: A, travel: M, hopTime: S } of o) {
      const R = y - v.onset, P = pt(0.59 + R / S) - pt(0.59 + (y - x) / S);
      if (P <= 0) continue;
      const O = pt(R / A), D = M * (2 * O - 1);
      g += P * (v.x + D * js(v.angle)), m += P * (v.y + D * mi(v.angle) + e * 0.64), T += P * (v.featured ? 0.42 : 1), b += P;
    }
    if (!b) return null;
    let E = 0;
    for (const [v, x] of a.entries()) {
      const A = Bt(0.59 + (y - s[v + 1].onset) / x.hopTime);
      E += mi(ki * A) ** 2 * (x.turn ? 1.45 : 1);
    }
    const h = qn(E);
    return {
      x: g / b,
      y: Math.min(414, m / b + e * h * (c ? 0.49 : 0.29)),
      z: 45 + 109 * h,
      alpha: Bt(T),
      jump: h
    };
  }
  return { frame: p, tip: _ };
}
const { sin: Ko, PI: Zo } = Math, kn = 27, al = 28, Po = 29, Lo = 30, ol = 31, cu = 32, Ir = 33, lu = ["失重上浮", "绕月滑行", "羽毛慢落", "云中侧翻", "潮汐回荡", "星海漫步", "失重漫游"], Do = (i) => i >= kn && i < Ir, Oa = ["浮空阶梯", "弦月星轨", "落羽信笺", "双子星桥", "潮汐丝带", "星尘透镜"], Ti = 40;
function uu(i) {
  return [
    [0.17, 697, -214],
    [0.54, 158, -274],
    [0.13, -686, 133],
    [0.47, 342, -116],
    [0.58, -127, 167],
    [0.23, 196, -776]
  ][i - kn];
}
function hu(i, t, e, n) {
  const r = Ko(Zo * e), s = Ko(2 * Zo * e);
  switch (i) {
    case kn:
      return { x: -t * n * 0.079 * r, y: 0, z: 86 * s };
    case al:
      return { x: 0, y: 267 * r, z: 264 * r };
    case Po:
      return { x: t * n * 0.093 * s, y: 0, z: 124 * r };
    case Lo:
      return { x: t * n * 0.065 * r, y: -173 * r, z: 132 * r };
    case ol:
      return { x: 0, y: 154 * s, z: -122 * r };
    default:
      return { x: t * n * 0.106 * r, y: -106 * s, z: 0 };
  }
}
function fu(i, t, e, n) {
  switch (i) {
    case kn:
      return { twist: -0.16 * e, tilt: 0.22 * e, swivel: t * 0.12 * n, pull: 94 * e, wide: 1.3 * e };
    case al:
      return { twist: 0.19 * n, tilt: 0.16 * e, swivel: -t * 0.52 * e, pull: 146 * e, wide: 0 };
    case Po:
      return { twist: 0.24 * n, tilt: -0.17 * e, swivel: t * 0.17 * n, pull: 118 * e, wide: 0 };
    case Lo:
      return { twist: 0.83 * e, tilt: 0.13 * n, swivel: t * 0.23 * e, pull: 204 * e, wide: 1.6 * e };
    case ol:
      return { twist: -0.23 * e, tilt: 0.16 * n, swivel: t * 0.2 * n, pull: 127 * n, wide: 0 };
    default:
      return { twist: -0.28 * e, tilt: -0.11 * n, swivel: t * 0.24 * e, pull: 58 * n, wide: 3.2 * e };
  }
}
function Jo(i, t) {
  const e = Math.floor(t), n = t - e;
  return i[e].float ? 1 : n < 0.5 && i[e - 1]?.float ? 1 - pt(n * 2.6) : i[e + 1]?.float ? pt(1 - (1 - n) * 2.6) : 0;
}
const Io = "180", du = 0, Qo = 1, pu = 2, cl = 1, mu = 2, On = 3, ci = 0, Ve = 1, zn = 2, ai = 0, or = 1, jo = 2, tc = 3, ec = 4, gu = 5, Ai = 100, _u = 101, vu = 102, xu = 103, Mu = 104, yu = 200, Su = 201, Eu = 202, bu = 203, Ba = 204, za = 205, Tu = 206, Au = 207, wu = 208, Ru = 209, Cu = 210, Pu = 211, Lu = 212, Du = 213, Iu = 214, ka = 0, Ha = 1, Ga = 2, lr = 3, Va = 4, Wa = 5, Xa = 6, qa = 7, ll = 0, Uu = 1, Nu = 2, oi = 0, Fu = 1, Ou = 2, Bu = 3, zu = 4, ku = 5, Hu = 6, Gu = 7, ul = 300, ur = 301, hr = 302, Ya = 303, $a = 304, Ws = 306, Ka = 1e3, Ri = 1001, Bs = 1002, Ze = 1003, Vu = 1004, as = 1005, En = 1006, ta = 1007, Ci = 1008, Gn = 1009, hl = 1010, fl = 1011, Gr = 1012, Uo = 1013, Li = 1014, bn = 1015, jr = 1016, No = 1017, Fo = 1018, Vr = 1020, dl = 35902, pl = 35899, ml = 1021, gl = 1022, _n = 1023, Wr = 1026, Xr = 1027, Oo = 1028, Bo = 1029, _l = 1030, zo = 1031, ko = 1033, Ps = 33776, Ls = 33777, Ds = 33778, Is = 33779, Za = 35840, Ja = 35841, Qa = 35842, ja = 35843, to = 36196, eo = 37492, no = 37496, io = 37808, ro = 37809, so = 37810, ao = 37811, oo = 37812, co = 37813, lo = 37814, uo = 37815, ho = 37816, fo = 37817, po = 37818, mo = 37819, go = 37820, _o = 37821, vo = 36492, xo = 36494, Mo = 36495, yo = 36283, So = 36284, Eo = 36285, bo = 36286, Wu = 3200, Xu = 3201, qu = 0, Yu = 1, ei = "", ke = "srgb", fr = "srgb-linear", zs = "linear", le = "srgb", Hi = 7680, nc = 519, $u = 512, Ku = 513, Zu = 514, vl = 515, Ju = 516, Qu = 517, ju = 518, th = 519, ic = 35044, Ur = 35048, rc = "300 es", Tn = 2e3, ks = 2001;
class xr {
  /**
   * Adds the given event listener to the given event type.
   *
   * @param {string} type - The type of event to listen to.
   * @param {Function} listener - The function that gets called when the event is fired.
   */
  addEventListener(t, e) {
    this._listeners === void 0 && (this._listeners = {});
    const n = this._listeners;
    n[t] === void 0 && (n[t] = []), n[t].indexOf(e) === -1 && n[t].push(e);
  }
  /**
   * Returns `true` if the given event listener has been added to the given event type.
   *
   * @param {string} type - The type of event.
   * @param {Function} listener - The listener to check.
   * @return {boolean} Whether the given event listener has been added to the given event type.
   */
  hasEventListener(t, e) {
    const n = this._listeners;
    return n === void 0 ? !1 : n[t] !== void 0 && n[t].indexOf(e) !== -1;
  }
  /**
   * Removes the given event listener from the given event type.
   *
   * @param {string} type - The type of event.
   * @param {Function} listener - The listener to remove.
   */
  removeEventListener(t, e) {
    const n = this._listeners;
    if (n === void 0) return;
    const r = n[t];
    if (r !== void 0) {
      const s = r.indexOf(e);
      s !== -1 && r.splice(s, 1);
    }
  }
  /**
   * Dispatches an event object.
   *
   * @param {Object} event - The event that gets fired.
   */
  dispatchEvent(t) {
    const e = this._listeners;
    if (e === void 0) return;
    const n = e[t.type];
    if (n !== void 0) {
      t.target = this;
      const r = n.slice(0);
      for (let s = 0, a = r.length; s < a; s++)
        r[s].call(this, t);
      t.target = null;
    }
  }
}
const Le = ["00", "01", "02", "03", "04", "05", "06", "07", "08", "09", "0a", "0b", "0c", "0d", "0e", "0f", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "1a", "1b", "1c", "1d", "1e", "1f", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "2a", "2b", "2c", "2d", "2e", "2f", "30", "31", "32", "33", "34", "35", "36", "37", "38", "39", "3a", "3b", "3c", "3d", "3e", "3f", "40", "41", "42", "43", "44", "45", "46", "47", "48", "49", "4a", "4b", "4c", "4d", "4e", "4f", "50", "51", "52", "53", "54", "55", "56", "57", "58", "59", "5a", "5b", "5c", "5d", "5e", "5f", "60", "61", "62", "63", "64", "65", "66", "67", "68", "69", "6a", "6b", "6c", "6d", "6e", "6f", "70", "71", "72", "73", "74", "75", "76", "77", "78", "79", "7a", "7b", "7c", "7d", "7e", "7f", "80", "81", "82", "83", "84", "85", "86", "87", "88", "89", "8a", "8b", "8c", "8d", "8e", "8f", "90", "91", "92", "93", "94", "95", "96", "97", "98", "99", "9a", "9b", "9c", "9d", "9e", "9f", "a0", "a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9", "aa", "ab", "ac", "ad", "ae", "af", "b0", "b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8", "b9", "ba", "bb", "bc", "bd", "be", "bf", "c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9", "ca", "cb", "cc", "cd", "ce", "cf", "d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8", "d9", "da", "db", "dc", "dd", "de", "df", "e0", "e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9", "ea", "eb", "ec", "ed", "ee", "ef", "f0", "f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9", "fa", "fb", "fc", "fd", "fe", "ff"], ea = Math.PI / 180, To = 180 / Math.PI;
function ts() {
  const i = Math.random() * 4294967295 | 0, t = Math.random() * 4294967295 | 0, e = Math.random() * 4294967295 | 0, n = Math.random() * 4294967295 | 0;
  return (Le[i & 255] + Le[i >> 8 & 255] + Le[i >> 16 & 255] + Le[i >> 24 & 255] + "-" + Le[t & 255] + Le[t >> 8 & 255] + "-" + Le[t >> 16 & 15 | 64] + Le[t >> 24 & 255] + "-" + Le[e & 63 | 128] + Le[e >> 8 & 255] + "-" + Le[e >> 16 & 255] + Le[e >> 24 & 255] + Le[n & 255] + Le[n >> 8 & 255] + Le[n >> 16 & 255] + Le[n >> 24 & 255]).toLowerCase();
}
function Qt(i, t, e) {
  return Math.max(t, Math.min(e, i));
}
function eh(i, t) {
  return (i % t + t) % t;
}
function na(i, t, e) {
  return (1 - e) * i + e * t;
}
function Tr(i, t) {
  switch (t.constructor) {
    case Float32Array:
      return i;
    case Uint32Array:
      return i / 4294967295;
    case Uint16Array:
      return i / 65535;
    case Uint8Array:
      return i / 255;
    case Int32Array:
      return Math.max(i / 2147483647, -1);
    case Int16Array:
      return Math.max(i / 32767, -1);
    case Int8Array:
      return Math.max(i / 127, -1);
    default:
      throw new Error("Invalid component type.");
  }
}
function Be(i, t) {
  switch (t.constructor) {
    case Float32Array:
      return i;
    case Uint32Array:
      return Math.round(i * 4294967295);
    case Uint16Array:
      return Math.round(i * 65535);
    case Uint8Array:
      return Math.round(i * 255);
    case Int32Array:
      return Math.round(i * 2147483647);
    case Int16Array:
      return Math.round(i * 32767);
    case Int8Array:
      return Math.round(i * 127);
    default:
      throw new Error("Invalid component type.");
  }
}
class qt {
  /**
   * Constructs a new 2D vector.
   *
   * @param {number} [x=0] - The x value of this vector.
   * @param {number} [y=0] - The y value of this vector.
   */
  constructor(t = 0, e = 0) {
    qt.prototype.isVector2 = !0, this.x = t, this.y = e;
  }
  /**
   * Alias for {@link Vector2#x}.
   *
   * @type {number}
   */
  get width() {
    return this.x;
  }
  set width(t) {
    this.x = t;
  }
  /**
   * Alias for {@link Vector2#y}.
   *
   * @type {number}
   */
  get height() {
    return this.y;
  }
  set height(t) {
    this.y = t;
  }
  /**
   * Sets the vector components.
   *
   * @param {number} x - The value of the x component.
   * @param {number} y - The value of the y component.
   * @return {Vector2} A reference to this vector.
   */
  set(t, e) {
    return this.x = t, this.y = e, this;
  }
  /**
   * Sets the vector components to the same value.
   *
   * @param {number} scalar - The value to set for all vector components.
   * @return {Vector2} A reference to this vector.
   */
  setScalar(t) {
    return this.x = t, this.y = t, this;
  }
  /**
   * Sets the vector's x component to the given value
   *
   * @param {number} x - The value to set.
   * @return {Vector2} A reference to this vector.
   */
  setX(t) {
    return this.x = t, this;
  }
  /**
   * Sets the vector's y component to the given value
   *
   * @param {number} y - The value to set.
   * @return {Vector2} A reference to this vector.
   */
  setY(t) {
    return this.y = t, this;
  }
  /**
   * Allows to set a vector component with an index.
   *
   * @param {number} index - The component index. `0` equals to x, `1` equals to y.
   * @param {number} value - The value to set.
   * @return {Vector2} A reference to this vector.
   */
  setComponent(t, e) {
    switch (t) {
      case 0:
        this.x = e;
        break;
      case 1:
        this.y = e;
        break;
      default:
        throw new Error("index is out of range: " + t);
    }
    return this;
  }
  /**
   * Returns the value of the vector component which matches the given index.
   *
   * @param {number} index - The component index. `0` equals to x, `1` equals to y.
   * @return {number} A vector component value.
   */
  getComponent(t) {
    switch (t) {
      case 0:
        return this.x;
      case 1:
        return this.y;
      default:
        throw new Error("index is out of range: " + t);
    }
  }
  /**
   * Returns a new vector with copied values from this instance.
   *
   * @return {Vector2} A clone of this instance.
   */
  clone() {
    return new this.constructor(this.x, this.y);
  }
  /**
   * Copies the values of the given vector to this instance.
   *
   * @param {Vector2} v - The vector to copy.
   * @return {Vector2} A reference to this vector.
   */
  copy(t) {
    return this.x = t.x, this.y = t.y, this;
  }
  /**
   * Adds the given vector to this instance.
   *
   * @param {Vector2} v - The vector to add.
   * @return {Vector2} A reference to this vector.
   */
  add(t) {
    return this.x += t.x, this.y += t.y, this;
  }
  /**
   * Adds the given scalar value to all components of this instance.
   *
   * @param {number} s - The scalar to add.
   * @return {Vector2} A reference to this vector.
   */
  addScalar(t) {
    return this.x += t, this.y += t, this;
  }
  /**
   * Adds the given vectors and stores the result in this instance.
   *
   * @param {Vector2} a - The first vector.
   * @param {Vector2} b - The second vector.
   * @return {Vector2} A reference to this vector.
   */
  addVectors(t, e) {
    return this.x = t.x + e.x, this.y = t.y + e.y, this;
  }
  /**
   * Adds the given vector scaled by the given factor to this instance.
   *
   * @param {Vector2} v - The vector.
   * @param {number} s - The factor that scales `v`.
   * @return {Vector2} A reference to this vector.
   */
  addScaledVector(t, e) {
    return this.x += t.x * e, this.y += t.y * e, this;
  }
  /**
   * Subtracts the given vector from this instance.
   *
   * @param {Vector2} v - The vector to subtract.
   * @return {Vector2} A reference to this vector.
   */
  sub(t) {
    return this.x -= t.x, this.y -= t.y, this;
  }
  /**
   * Subtracts the given scalar value from all components of this instance.
   *
   * @param {number} s - The scalar to subtract.
   * @return {Vector2} A reference to this vector.
   */
  subScalar(t) {
    return this.x -= t, this.y -= t, this;
  }
  /**
   * Subtracts the given vectors and stores the result in this instance.
   *
   * @param {Vector2} a - The first vector.
   * @param {Vector2} b - The second vector.
   * @return {Vector2} A reference to this vector.
   */
  subVectors(t, e) {
    return this.x = t.x - e.x, this.y = t.y - e.y, this;
  }
  /**
   * Multiplies the given vector with this instance.
   *
   * @param {Vector2} v - The vector to multiply.
   * @return {Vector2} A reference to this vector.
   */
  multiply(t) {
    return this.x *= t.x, this.y *= t.y, this;
  }
  /**
   * Multiplies the given scalar value with all components of this instance.
   *
   * @param {number} scalar - The scalar to multiply.
   * @return {Vector2} A reference to this vector.
   */
  multiplyScalar(t) {
    return this.x *= t, this.y *= t, this;
  }
  /**
   * Divides this instance by the given vector.
   *
   * @param {Vector2} v - The vector to divide.
   * @return {Vector2} A reference to this vector.
   */
  divide(t) {
    return this.x /= t.x, this.y /= t.y, this;
  }
  /**
   * Divides this vector by the given scalar.
   *
   * @param {number} scalar - The scalar to divide.
   * @return {Vector2} A reference to this vector.
   */
  divideScalar(t) {
    return this.multiplyScalar(1 / t);
  }
  /**
   * Multiplies this vector (with an implicit 1 as the 3rd component) by
   * the given 3x3 matrix.
   *
   * @param {Matrix3} m - The matrix to apply.
   * @return {Vector2} A reference to this vector.
   */
  applyMatrix3(t) {
    const e = this.x, n = this.y, r = t.elements;
    return this.x = r[0] * e + r[3] * n + r[6], this.y = r[1] * e + r[4] * n + r[7], this;
  }
  /**
   * If this vector's x or y value is greater than the given vector's x or y
   * value, replace that value with the corresponding min value.
   *
   * @param {Vector2} v - The vector.
   * @return {Vector2} A reference to this vector.
   */
  min(t) {
    return this.x = Math.min(this.x, t.x), this.y = Math.min(this.y, t.y), this;
  }
  /**
   * If this vector's x or y value is less than the given vector's x or y
   * value, replace that value with the corresponding max value.
   *
   * @param {Vector2} v - The vector.
   * @return {Vector2} A reference to this vector.
   */
  max(t) {
    return this.x = Math.max(this.x, t.x), this.y = Math.max(this.y, t.y), this;
  }
  /**
   * If this vector's x or y value is greater than the max vector's x or y
   * value, it is replaced by the corresponding value.
   * If this vector's x or y value is less than the min vector's x or y value,
   * it is replaced by the corresponding value.
   *
   * @param {Vector2} min - The minimum x and y values.
   * @param {Vector2} max - The maximum x and y values in the desired range.
   * @return {Vector2} A reference to this vector.
   */
  clamp(t, e) {
    return this.x = Qt(this.x, t.x, e.x), this.y = Qt(this.y, t.y, e.y), this;
  }
  /**
   * If this vector's x or y values are greater than the max value, they are
   * replaced by the max value.
   * If this vector's x or y values are less than the min value, they are
   * replaced by the min value.
   *
   * @param {number} minVal - The minimum value the components will be clamped to.
   * @param {number} maxVal - The maximum value the components will be clamped to.
   * @return {Vector2} A reference to this vector.
   */
  clampScalar(t, e) {
    return this.x = Qt(this.x, t, e), this.y = Qt(this.y, t, e), this;
  }
  /**
   * If this vector's length is greater than the max value, it is replaced by
   * the max value.
   * If this vector's length is less than the min value, it is replaced by the
   * min value.
   *
   * @param {number} min - The minimum value the vector length will be clamped to.
   * @param {number} max - The maximum value the vector length will be clamped to.
   * @return {Vector2} A reference to this vector.
   */
  clampLength(t, e) {
    const n = this.length();
    return this.divideScalar(n || 1).multiplyScalar(Qt(n, t, e));
  }
  /**
   * The components of this vector are rounded down to the nearest integer value.
   *
   * @return {Vector2} A reference to this vector.
   */
  floor() {
    return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this;
  }
  /**
   * The components of this vector are rounded up to the nearest integer value.
   *
   * @return {Vector2} A reference to this vector.
   */
  ceil() {
    return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this;
  }
  /**
   * The components of this vector are rounded to the nearest integer value
   *
   * @return {Vector2} A reference to this vector.
   */
  round() {
    return this.x = Math.round(this.x), this.y = Math.round(this.y), this;
  }
  /**
   * The components of this vector are rounded towards zero (up if negative,
   * down if positive) to an integer value.
   *
   * @return {Vector2} A reference to this vector.
   */
  roundToZero() {
    return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this;
  }
  /**
   * Inverts this vector - i.e. sets x = -x and y = -y.
   *
   * @return {Vector2} A reference to this vector.
   */
  negate() {
    return this.x = -this.x, this.y = -this.y, this;
  }
  /**
   * Calculates the dot product of the given vector with this instance.
   *
   * @param {Vector2} v - The vector to compute the dot product with.
   * @return {number} The result of the dot product.
   */
  dot(t) {
    return this.x * t.x + this.y * t.y;
  }
  /**
   * Calculates the cross product of the given vector with this instance.
   *
   * @param {Vector2} v - The vector to compute the cross product with.
   * @return {number} The result of the cross product.
   */
  cross(t) {
    return this.x * t.y - this.y * t.x;
  }
  /**
   * Computes the square of the Euclidean length (straight-line length) from
   * (0, 0) to (x, y). If you are comparing the lengths of vectors, you should
   * compare the length squared instead as it is slightly more efficient to calculate.
   *
   * @return {number} The square length of this vector.
   */
  lengthSq() {
    return this.x * this.x + this.y * this.y;
  }
  /**
   * Computes the  Euclidean length (straight-line length) from (0, 0) to (x, y).
   *
   * @return {number} The length of this vector.
   */
  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }
  /**
   * Computes the Manhattan length of this vector.
   *
   * @return {number} The length of this vector.
   */
  manhattanLength() {
    return Math.abs(this.x) + Math.abs(this.y);
  }
  /**
   * Converts this vector to a unit vector - that is, sets it equal to a vector
   * with the same direction as this one, but with a vector length of `1`.
   *
   * @return {Vector2} A reference to this vector.
   */
  normalize() {
    return this.divideScalar(this.length() || 1);
  }
  /**
   * Computes the angle in radians of this vector with respect to the positive x-axis.
   *
   * @return {number} The angle in radians.
   */
  angle() {
    return Math.atan2(-this.y, -this.x) + Math.PI;
  }
  /**
   * Returns the angle between the given vector and this instance in radians.
   *
   * @param {Vector2} v - The vector to compute the angle with.
   * @return {number} The angle in radians.
   */
  angleTo(t) {
    const e = Math.sqrt(this.lengthSq() * t.lengthSq());
    if (e === 0) return Math.PI / 2;
    const n = this.dot(t) / e;
    return Math.acos(Qt(n, -1, 1));
  }
  /**
   * Computes the distance from the given vector to this instance.
   *
   * @param {Vector2} v - The vector to compute the distance to.
   * @return {number} The distance.
   */
  distanceTo(t) {
    return Math.sqrt(this.distanceToSquared(t));
  }
  /**
   * Computes the squared distance from the given vector to this instance.
   * If you are just comparing the distance with another distance, you should compare
   * the distance squared instead as it is slightly more efficient to calculate.
   *
   * @param {Vector2} v - The vector to compute the squared distance to.
   * @return {number} The squared distance.
   */
  distanceToSquared(t) {
    const e = this.x - t.x, n = this.y - t.y;
    return e * e + n * n;
  }
  /**
   * Computes the Manhattan distance from the given vector to this instance.
   *
   * @param {Vector2} v - The vector to compute the Manhattan distance to.
   * @return {number} The Manhattan distance.
   */
  manhattanDistanceTo(t) {
    return Math.abs(this.x - t.x) + Math.abs(this.y - t.y);
  }
  /**
   * Sets this vector to a vector with the same direction as this one, but
   * with the specified length.
   *
   * @param {number} length - The new length of this vector.
   * @return {Vector2} A reference to this vector.
   */
  setLength(t) {
    return this.normalize().multiplyScalar(t);
  }
  /**
   * Linearly interpolates between the given vector and this instance, where
   * alpha is the percent distance along the line - alpha = 0 will be this
   * vector, and alpha = 1 will be the given one.
   *
   * @param {Vector2} v - The vector to interpolate towards.
   * @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
   * @return {Vector2} A reference to this vector.
   */
  lerp(t, e) {
    return this.x += (t.x - this.x) * e, this.y += (t.y - this.y) * e, this;
  }
  /**
   * Linearly interpolates between the given vectors, where alpha is the percent
   * distance along the line - alpha = 0 will be first vector, and alpha = 1 will
   * be the second one. The result is stored in this instance.
   *
   * @param {Vector2} v1 - The first vector.
   * @param {Vector2} v2 - The second vector.
   * @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
   * @return {Vector2} A reference to this vector.
   */
  lerpVectors(t, e, n) {
    return this.x = t.x + (e.x - t.x) * n, this.y = t.y + (e.y - t.y) * n, this;
  }
  /**
   * Returns `true` if this vector is equal with the given one.
   *
   * @param {Vector2} v - The vector to test for equality.
   * @return {boolean} Whether this vector is equal with the given one.
   */
  equals(t) {
    return t.x === this.x && t.y === this.y;
  }
  /**
   * Sets this vector's x value to be `array[ offset ]` and y
   * value to be `array[ offset + 1 ]`.
   *
   * @param {Array<number>} array - An array holding the vector component values.
   * @param {number} [offset=0] - The offset into the array.
   * @return {Vector2} A reference to this vector.
   */
  fromArray(t, e = 0) {
    return this.x = t[e], this.y = t[e + 1], this;
  }
  /**
   * Writes the components of this vector to the given array. If no array is provided,
   * the method returns a new instance.
   *
   * @param {Array<number>} [array=[]] - The target array holding the vector components.
   * @param {number} [offset=0] - Index of the first element in the array.
   * @return {Array<number>} The vector components.
   */
  toArray(t = [], e = 0) {
    return t[e] = this.x, t[e + 1] = this.y, t;
  }
  /**
   * Sets the components of this vector from the given buffer attribute.
   *
   * @param {BufferAttribute} attribute - The buffer attribute holding vector data.
   * @param {number} index - The index into the attribute.
   * @return {Vector2} A reference to this vector.
   */
  fromBufferAttribute(t, e) {
    return this.x = t.getX(e), this.y = t.getY(e), this;
  }
  /**
   * Rotates this vector around the given center by the given angle.
   *
   * @param {Vector2} center - The point around which to rotate.
   * @param {number} angle - The angle to rotate, in radians.
   * @return {Vector2} A reference to this vector.
   */
  rotateAround(t, e) {
    const n = Math.cos(e), r = Math.sin(e), s = this.x - t.x, a = this.y - t.y;
    return this.x = s * n - a * r + t.x, this.y = s * r + a * n + t.y, this;
  }
  /**
   * Sets each component of this vector to a pseudo-random value between `0` and
   * `1`, excluding `1`.
   *
   * @return {Vector2} A reference to this vector.
   */
  random() {
    return this.x = Math.random(), this.y = Math.random(), this;
  }
  *[Symbol.iterator]() {
    yield this.x, yield this.y;
  }
}
class es {
  /**
   * Constructs a new quaternion.
   *
   * @param {number} [x=0] - The x value of this quaternion.
   * @param {number} [y=0] - The y value of this quaternion.
   * @param {number} [z=0] - The z value of this quaternion.
   * @param {number} [w=1] - The w value of this quaternion.
   */
  constructor(t = 0, e = 0, n = 0, r = 1) {
    this.isQuaternion = !0, this._x = t, this._y = e, this._z = n, this._w = r;
  }
  /**
   * Interpolates between two quaternions via SLERP. This implementation assumes the
   * quaternion data are managed  in flat arrays.
   *
   * @param {Array<number>} dst - The destination array.
   * @param {number} dstOffset - An offset into the destination array.
   * @param {Array<number>} src0 - The source array of the first quaternion.
   * @param {number} srcOffset0 - An offset into the first source array.
   * @param {Array<number>} src1 -  The source array of the second quaternion.
   * @param {number} srcOffset1 - An offset into the second source array.
   * @param {number} t - The interpolation factor in the range `[0,1]`.
   * @see {@link Quaternion#slerp}
   */
  static slerpFlat(t, e, n, r, s, a, o) {
    let c = n[r + 0], l = n[r + 1], u = n[r + 2], f = n[r + 3];
    const d = s[a + 0], p = s[a + 1], _ = s[a + 2], y = s[a + 3];
    if (o === 0) {
      t[e + 0] = c, t[e + 1] = l, t[e + 2] = u, t[e + 3] = f;
      return;
    }
    if (o === 1) {
      t[e + 0] = d, t[e + 1] = p, t[e + 2] = _, t[e + 3] = y;
      return;
    }
    if (f !== y || c !== d || l !== p || u !== _) {
      let g = 1 - o;
      const m = c * d + l * p + u * _ + f * y, b = m >= 0 ? 1 : -1, T = 1 - m * m;
      if (T > Number.EPSILON) {
        const h = Math.sqrt(T), v = Math.atan2(h, m * b);
        g = Math.sin(g * v) / h, o = Math.sin(o * v) / h;
      }
      const E = o * b;
      if (c = c * g + d * E, l = l * g + p * E, u = u * g + _ * E, f = f * g + y * E, g === 1 - o) {
        const h = 1 / Math.sqrt(c * c + l * l + u * u + f * f);
        c *= h, l *= h, u *= h, f *= h;
      }
    }
    t[e] = c, t[e + 1] = l, t[e + 2] = u, t[e + 3] = f;
  }
  /**
   * Multiplies two quaternions. This implementation assumes the quaternion data are managed
   * in flat arrays.
   *
   * @param {Array<number>} dst - The destination array.
   * @param {number} dstOffset - An offset into the destination array.
   * @param {Array<number>} src0 - The source array of the first quaternion.
   * @param {number} srcOffset0 - An offset into the first source array.
   * @param {Array<number>} src1 -  The source array of the second quaternion.
   * @param {number} srcOffset1 - An offset into the second source array.
   * @return {Array<number>} The destination array.
   * @see {@link Quaternion#multiplyQuaternions}.
   */
  static multiplyQuaternionsFlat(t, e, n, r, s, a) {
    const o = n[r], c = n[r + 1], l = n[r + 2], u = n[r + 3], f = s[a], d = s[a + 1], p = s[a + 2], _ = s[a + 3];
    return t[e] = o * _ + u * f + c * p - l * d, t[e + 1] = c * _ + u * d + l * f - o * p, t[e + 2] = l * _ + u * p + o * d - c * f, t[e + 3] = u * _ - o * f - c * d - l * p, t;
  }
  /**
   * The x value of this quaternion.
   *
   * @type {number}
   * @default 0
   */
  get x() {
    return this._x;
  }
  set x(t) {
    this._x = t, this._onChangeCallback();
  }
  /**
   * The y value of this quaternion.
   *
   * @type {number}
   * @default 0
   */
  get y() {
    return this._y;
  }
  set y(t) {
    this._y = t, this._onChangeCallback();
  }
  /**
   * The z value of this quaternion.
   *
   * @type {number}
   * @default 0
   */
  get z() {
    return this._z;
  }
  set z(t) {
    this._z = t, this._onChangeCallback();
  }
  /**
   * The w value of this quaternion.
   *
   * @type {number}
   * @default 1
   */
  get w() {
    return this._w;
  }
  set w(t) {
    this._w = t, this._onChangeCallback();
  }
  /**
   * Sets the quaternion components.
   *
   * @param {number} x - The x value of this quaternion.
   * @param {number} y - The y value of this quaternion.
   * @param {number} z - The z value of this quaternion.
   * @param {number} w - The w value of this quaternion.
   * @return {Quaternion} A reference to this quaternion.
   */
  set(t, e, n, r) {
    return this._x = t, this._y = e, this._z = n, this._w = r, this._onChangeCallback(), this;
  }
  /**
   * Returns a new quaternion with copied values from this instance.
   *
   * @return {Quaternion} A clone of this instance.
   */
  clone() {
    return new this.constructor(this._x, this._y, this._z, this._w);
  }
  /**
   * Copies the values of the given quaternion to this instance.
   *
   * @param {Quaternion} quaternion - The quaternion to copy.
   * @return {Quaternion} A reference to this quaternion.
   */
  copy(t) {
    return this._x = t.x, this._y = t.y, this._z = t.z, this._w = t.w, this._onChangeCallback(), this;
  }
  /**
   * Sets this quaternion from the rotation specified by the given
   * Euler angles.
   *
   * @param {Euler} euler - The Euler angles.
   * @param {boolean} [update=true] - Whether the internal `onChange` callback should be executed or not.
   * @return {Quaternion} A reference to this quaternion.
   */
  setFromEuler(t, e = !0) {
    const n = t._x, r = t._y, s = t._z, a = t._order, o = Math.cos, c = Math.sin, l = o(n / 2), u = o(r / 2), f = o(s / 2), d = c(n / 2), p = c(r / 2), _ = c(s / 2);
    switch (a) {
      case "XYZ":
        this._x = d * u * f + l * p * _, this._y = l * p * f - d * u * _, this._z = l * u * _ + d * p * f, this._w = l * u * f - d * p * _;
        break;
      case "YXZ":
        this._x = d * u * f + l * p * _, this._y = l * p * f - d * u * _, this._z = l * u * _ - d * p * f, this._w = l * u * f + d * p * _;
        break;
      case "ZXY":
        this._x = d * u * f - l * p * _, this._y = l * p * f + d * u * _, this._z = l * u * _ + d * p * f, this._w = l * u * f - d * p * _;
        break;
      case "ZYX":
        this._x = d * u * f - l * p * _, this._y = l * p * f + d * u * _, this._z = l * u * _ - d * p * f, this._w = l * u * f + d * p * _;
        break;
      case "YZX":
        this._x = d * u * f + l * p * _, this._y = l * p * f + d * u * _, this._z = l * u * _ - d * p * f, this._w = l * u * f - d * p * _;
        break;
      case "XZY":
        this._x = d * u * f - l * p * _, this._y = l * p * f - d * u * _, this._z = l * u * _ + d * p * f, this._w = l * u * f + d * p * _;
        break;
      default:
        console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: " + a);
    }
    return e === !0 && this._onChangeCallback(), this;
  }
  /**
   * Sets this quaternion from the given axis and angle.
   *
   * @param {Vector3} axis - The normalized axis.
   * @param {number} angle - The angle in radians.
   * @return {Quaternion} A reference to this quaternion.
   */
  setFromAxisAngle(t, e) {
    const n = e / 2, r = Math.sin(n);
    return this._x = t.x * r, this._y = t.y * r, this._z = t.z * r, this._w = Math.cos(n), this._onChangeCallback(), this;
  }
  /**
   * Sets this quaternion from the given rotation matrix.
   *
   * @param {Matrix4} m - A 4x4 matrix of which the upper 3x3 of matrix is a pure rotation matrix (i.e. unscaled).
   * @return {Quaternion} A reference to this quaternion.
   */
  setFromRotationMatrix(t) {
    const e = t.elements, n = e[0], r = e[4], s = e[8], a = e[1], o = e[5], c = e[9], l = e[2], u = e[6], f = e[10], d = n + o + f;
    if (d > 0) {
      const p = 0.5 / Math.sqrt(d + 1);
      this._w = 0.25 / p, this._x = (u - c) * p, this._y = (s - l) * p, this._z = (a - r) * p;
    } else if (n > o && n > f) {
      const p = 2 * Math.sqrt(1 + n - o - f);
      this._w = (u - c) / p, this._x = 0.25 * p, this._y = (r + a) / p, this._z = (s + l) / p;
    } else if (o > f) {
      const p = 2 * Math.sqrt(1 + o - n - f);
      this._w = (s - l) / p, this._x = (r + a) / p, this._y = 0.25 * p, this._z = (c + u) / p;
    } else {
      const p = 2 * Math.sqrt(1 + f - n - o);
      this._w = (a - r) / p, this._x = (s + l) / p, this._y = (c + u) / p, this._z = 0.25 * p;
    }
    return this._onChangeCallback(), this;
  }
  /**
   * Sets this quaternion to the rotation required to rotate the direction vector
   * `vFrom` to the direction vector `vTo`.
   *
   * @param {Vector3} vFrom - The first (normalized) direction vector.
   * @param {Vector3} vTo - The second (normalized) direction vector.
   * @return {Quaternion} A reference to this quaternion.
   */
  setFromUnitVectors(t, e) {
    let n = t.dot(e) + 1;
    return n < 1e-8 ? (n = 0, Math.abs(t.x) > Math.abs(t.z) ? (this._x = -t.y, this._y = t.x, this._z = 0, this._w = n) : (this._x = 0, this._y = -t.z, this._z = t.y, this._w = n)) : (this._x = t.y * e.z - t.z * e.y, this._y = t.z * e.x - t.x * e.z, this._z = t.x * e.y - t.y * e.x, this._w = n), this.normalize();
  }
  /**
   * Returns the angle between this quaternion and the given one in radians.
   *
   * @param {Quaternion} q - The quaternion to compute the angle with.
   * @return {number} The angle in radians.
   */
  angleTo(t) {
    return 2 * Math.acos(Math.abs(Qt(this.dot(t), -1, 1)));
  }
  /**
   * Rotates this quaternion by a given angular step to the given quaternion.
   * The method ensures that the final quaternion will not overshoot `q`.
   *
   * @param {Quaternion} q - The target quaternion.
   * @param {number} step - The angular step in radians.
   * @return {Quaternion} A reference to this quaternion.
   */
  rotateTowards(t, e) {
    const n = this.angleTo(t);
    if (n === 0) return this;
    const r = Math.min(1, e / n);
    return this.slerp(t, r), this;
  }
  /**
   * Sets this quaternion to the identity quaternion; that is, to the
   * quaternion that represents "no rotation".
   *
   * @return {Quaternion} A reference to this quaternion.
   */
  identity() {
    return this.set(0, 0, 0, 1);
  }
  /**
   * Inverts this quaternion via {@link Quaternion#conjugate}. The
   * quaternion is assumed to have unit length.
   *
   * @return {Quaternion} A reference to this quaternion.
   */
  invert() {
    return this.conjugate();
  }
  /**
   * Returns the rotational conjugate of this quaternion. The conjugate of a
   * quaternion represents the same rotation in the opposite direction about
   * the rotational axis.
   *
   * @return {Quaternion} A reference to this quaternion.
   */
  conjugate() {
    return this._x *= -1, this._y *= -1, this._z *= -1, this._onChangeCallback(), this;
  }
  /**
   * Calculates the dot product of this quaternion and the given one.
   *
   * @param {Quaternion} v - The quaternion to compute the dot product with.
   * @return {number} The result of the dot product.
   */
  dot(t) {
    return this._x * t._x + this._y * t._y + this._z * t._z + this._w * t._w;
  }
  /**
   * Computes the squared Euclidean length (straight-line length) of this quaternion,
   * considered as a 4 dimensional vector. This can be useful if you are comparing the
   * lengths of two quaternions, as this is a slightly more efficient calculation than
   * {@link Quaternion#length}.
   *
   * @return {number} The squared Euclidean length.
   */
  lengthSq() {
    return this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w;
  }
  /**
   * Computes the Euclidean length (straight-line length) of this quaternion,
   * considered as a 4 dimensional vector.
   *
   * @return {number} The Euclidean length.
   */
  length() {
    return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w);
  }
  /**
   * Normalizes this quaternion - that is, calculated the quaternion that performs
   * the same rotation as this one, but has a length equal to `1`.
   *
   * @return {Quaternion} A reference to this quaternion.
   */
  normalize() {
    let t = this.length();
    return t === 0 ? (this._x = 0, this._y = 0, this._z = 0, this._w = 1) : (t = 1 / t, this._x = this._x * t, this._y = this._y * t, this._z = this._z * t, this._w = this._w * t), this._onChangeCallback(), this;
  }
  /**
   * Multiplies this quaternion by the given one.
   *
   * @param {Quaternion} q - The quaternion.
   * @return {Quaternion} A reference to this quaternion.
   */
  multiply(t) {
    return this.multiplyQuaternions(this, t);
  }
  /**
   * Pre-multiplies this quaternion by the given one.
   *
   * @param {Quaternion} q - The quaternion.
   * @return {Quaternion} A reference to this quaternion.
   */
  premultiply(t) {
    return this.multiplyQuaternions(t, this);
  }
  /**
   * Multiplies the given quaternions and stores the result in this instance.
   *
   * @param {Quaternion} a - The first quaternion.
   * @param {Quaternion} b - The second quaternion.
   * @return {Quaternion} A reference to this quaternion.
   */
  multiplyQuaternions(t, e) {
    const n = t._x, r = t._y, s = t._z, a = t._w, o = e._x, c = e._y, l = e._z, u = e._w;
    return this._x = n * u + a * o + r * l - s * c, this._y = r * u + a * c + s * o - n * l, this._z = s * u + a * l + n * c - r * o, this._w = a * u - n * o - r * c - s * l, this._onChangeCallback(), this;
  }
  /**
   * Performs a spherical linear interpolation between quaternions.
   *
   * @param {Quaternion} qb - The target quaternion.
   * @param {number} t - The interpolation factor in the closed interval `[0, 1]`.
   * @return {Quaternion} A reference to this quaternion.
   */
  slerp(t, e) {
    if (e === 0) return this;
    if (e === 1) return this.copy(t);
    const n = this._x, r = this._y, s = this._z, a = this._w;
    let o = a * t._w + n * t._x + r * t._y + s * t._z;
    if (o < 0 ? (this._w = -t._w, this._x = -t._x, this._y = -t._y, this._z = -t._z, o = -o) : this.copy(t), o >= 1)
      return this._w = a, this._x = n, this._y = r, this._z = s, this;
    const c = 1 - o * o;
    if (c <= Number.EPSILON) {
      const p = 1 - e;
      return this._w = p * a + e * this._w, this._x = p * n + e * this._x, this._y = p * r + e * this._y, this._z = p * s + e * this._z, this.normalize(), this;
    }
    const l = Math.sqrt(c), u = Math.atan2(l, o), f = Math.sin((1 - e) * u) / l, d = Math.sin(e * u) / l;
    return this._w = a * f + this._w * d, this._x = n * f + this._x * d, this._y = r * f + this._y * d, this._z = s * f + this._z * d, this._onChangeCallback(), this;
  }
  /**
   * Performs a spherical linear interpolation between the given quaternions
   * and stores the result in this quaternion.
   *
   * @param {Quaternion} qa - The source quaternion.
   * @param {Quaternion} qb - The target quaternion.
   * @param {number} t - The interpolation factor in the closed interval `[0, 1]`.
   * @return {Quaternion} A reference to this quaternion.
   */
  slerpQuaternions(t, e, n) {
    return this.copy(t).slerp(e, n);
  }
  /**
   * Sets this quaternion to a uniformly random, normalized quaternion.
   *
   * @return {Quaternion} A reference to this quaternion.
   */
  random() {
    const t = 2 * Math.PI * Math.random(), e = 2 * Math.PI * Math.random(), n = Math.random(), r = Math.sqrt(1 - n), s = Math.sqrt(n);
    return this.set(
      r * Math.sin(t),
      r * Math.cos(t),
      s * Math.sin(e),
      s * Math.cos(e)
    );
  }
  /**
   * Returns `true` if this quaternion is equal with the given one.
   *
   * @param {Quaternion} quaternion - The quaternion to test for equality.
   * @return {boolean} Whether this quaternion is equal with the given one.
   */
  equals(t) {
    return t._x === this._x && t._y === this._y && t._z === this._z && t._w === this._w;
  }
  /**
   * Sets this quaternion's components from the given array.
   *
   * @param {Array<number>} array - An array holding the quaternion component values.
   * @param {number} [offset=0] - The offset into the array.
   * @return {Quaternion} A reference to this quaternion.
   */
  fromArray(t, e = 0) {
    return this._x = t[e], this._y = t[e + 1], this._z = t[e + 2], this._w = t[e + 3], this._onChangeCallback(), this;
  }
  /**
   * Writes the components of this quaternion to the given array. If no array is provided,
   * the method returns a new instance.
   *
   * @param {Array<number>} [array=[]] - The target array holding the quaternion components.
   * @param {number} [offset=0] - Index of the first element in the array.
   * @return {Array<number>} The quaternion components.
   */
  toArray(t = [], e = 0) {
    return t[e] = this._x, t[e + 1] = this._y, t[e + 2] = this._z, t[e + 3] = this._w, t;
  }
  /**
   * Sets the components of this quaternion from the given buffer attribute.
   *
   * @param {BufferAttribute} attribute - The buffer attribute holding quaternion data.
   * @param {number} index - The index into the attribute.
   * @return {Quaternion} A reference to this quaternion.
   */
  fromBufferAttribute(t, e) {
    return this._x = t.getX(e), this._y = t.getY(e), this._z = t.getZ(e), this._w = t.getW(e), this._onChangeCallback(), this;
  }
  /**
   * This methods defines the serialization result of this class. Returns the
   * numerical elements of this quaternion in an array of format `[x, y, z, w]`.
   *
   * @return {Array<number>} The serialized quaternion.
   */
  toJSON() {
    return this.toArray();
  }
  _onChange(t) {
    return this._onChangeCallback = t, this;
  }
  _onChangeCallback() {
  }
  *[Symbol.iterator]() {
    yield this._x, yield this._y, yield this._z, yield this._w;
  }
}
class W {
  /**
   * Constructs a new 3D vector.
   *
   * @param {number} [x=0] - The x value of this vector.
   * @param {number} [y=0] - The y value of this vector.
   * @param {number} [z=0] - The z value of this vector.
   */
  constructor(t = 0, e = 0, n = 0) {
    W.prototype.isVector3 = !0, this.x = t, this.y = e, this.z = n;
  }
  /**
   * Sets the vector components.
   *
   * @param {number} x - The value of the x component.
   * @param {number} y - The value of the y component.
   * @param {number} z - The value of the z component.
   * @return {Vector3} A reference to this vector.
   */
  set(t, e, n) {
    return n === void 0 && (n = this.z), this.x = t, this.y = e, this.z = n, this;
  }
  /**
   * Sets the vector components to the same value.
   *
   * @param {number} scalar - The value to set for all vector components.
   * @return {Vector3} A reference to this vector.
   */
  setScalar(t) {
    return this.x = t, this.y = t, this.z = t, this;
  }
  /**
   * Sets the vector's x component to the given value
   *
   * @param {number} x - The value to set.
   * @return {Vector3} A reference to this vector.
   */
  setX(t) {
    return this.x = t, this;
  }
  /**
   * Sets the vector's y component to the given value
   *
   * @param {number} y - The value to set.
   * @return {Vector3} A reference to this vector.
   */
  setY(t) {
    return this.y = t, this;
  }
  /**
   * Sets the vector's z component to the given value
   *
   * @param {number} z - The value to set.
   * @return {Vector3} A reference to this vector.
   */
  setZ(t) {
    return this.z = t, this;
  }
  /**
   * Allows to set a vector component with an index.
   *
   * @param {number} index - The component index. `0` equals to x, `1` equals to y, `2` equals to z.
   * @param {number} value - The value to set.
   * @return {Vector3} A reference to this vector.
   */
  setComponent(t, e) {
    switch (t) {
      case 0:
        this.x = e;
        break;
      case 1:
        this.y = e;
        break;
      case 2:
        this.z = e;
        break;
      default:
        throw new Error("index is out of range: " + t);
    }
    return this;
  }
  /**
   * Returns the value of the vector component which matches the given index.
   *
   * @param {number} index - The component index. `0` equals to x, `1` equals to y, `2` equals to z.
   * @return {number} A vector component value.
   */
  getComponent(t) {
    switch (t) {
      case 0:
        return this.x;
      case 1:
        return this.y;
      case 2:
        return this.z;
      default:
        throw new Error("index is out of range: " + t);
    }
  }
  /**
   * Returns a new vector with copied values from this instance.
   *
   * @return {Vector3} A clone of this instance.
   */
  clone() {
    return new this.constructor(this.x, this.y, this.z);
  }
  /**
   * Copies the values of the given vector to this instance.
   *
   * @param {Vector3} v - The vector to copy.
   * @return {Vector3} A reference to this vector.
   */
  copy(t) {
    return this.x = t.x, this.y = t.y, this.z = t.z, this;
  }
  /**
   * Adds the given vector to this instance.
   *
   * @param {Vector3} v - The vector to add.
   * @return {Vector3} A reference to this vector.
   */
  add(t) {
    return this.x += t.x, this.y += t.y, this.z += t.z, this;
  }
  /**
   * Adds the given scalar value to all components of this instance.
   *
   * @param {number} s - The scalar to add.
   * @return {Vector3} A reference to this vector.
   */
  addScalar(t) {
    return this.x += t, this.y += t, this.z += t, this;
  }
  /**
   * Adds the given vectors and stores the result in this instance.
   *
   * @param {Vector3} a - The first vector.
   * @param {Vector3} b - The second vector.
   * @return {Vector3} A reference to this vector.
   */
  addVectors(t, e) {
    return this.x = t.x + e.x, this.y = t.y + e.y, this.z = t.z + e.z, this;
  }
  /**
   * Adds the given vector scaled by the given factor to this instance.
   *
   * @param {Vector3|Vector4} v - The vector.
   * @param {number} s - The factor that scales `v`.
   * @return {Vector3} A reference to this vector.
   */
  addScaledVector(t, e) {
    return this.x += t.x * e, this.y += t.y * e, this.z += t.z * e, this;
  }
  /**
   * Subtracts the given vector from this instance.
   *
   * @param {Vector3} v - The vector to subtract.
   * @return {Vector3} A reference to this vector.
   */
  sub(t) {
    return this.x -= t.x, this.y -= t.y, this.z -= t.z, this;
  }
  /**
   * Subtracts the given scalar value from all components of this instance.
   *
   * @param {number} s - The scalar to subtract.
   * @return {Vector3} A reference to this vector.
   */
  subScalar(t) {
    return this.x -= t, this.y -= t, this.z -= t, this;
  }
  /**
   * Subtracts the given vectors and stores the result in this instance.
   *
   * @param {Vector3} a - The first vector.
   * @param {Vector3} b - The second vector.
   * @return {Vector3} A reference to this vector.
   */
  subVectors(t, e) {
    return this.x = t.x - e.x, this.y = t.y - e.y, this.z = t.z - e.z, this;
  }
  /**
   * Multiplies the given vector with this instance.
   *
   * @param {Vector3} v - The vector to multiply.
   * @return {Vector3} A reference to this vector.
   */
  multiply(t) {
    return this.x *= t.x, this.y *= t.y, this.z *= t.z, this;
  }
  /**
   * Multiplies the given scalar value with all components of this instance.
   *
   * @param {number} scalar - The scalar to multiply.
   * @return {Vector3} A reference to this vector.
   */
  multiplyScalar(t) {
    return this.x *= t, this.y *= t, this.z *= t, this;
  }
  /**
   * Multiplies the given vectors and stores the result in this instance.
   *
   * @param {Vector3} a - The first vector.
   * @param {Vector3} b - The second vector.
   * @return {Vector3} A reference to this vector.
   */
  multiplyVectors(t, e) {
    return this.x = t.x * e.x, this.y = t.y * e.y, this.z = t.z * e.z, this;
  }
  /**
   * Applies the given Euler rotation to this vector.
   *
   * @param {Euler} euler - The Euler angles.
   * @return {Vector3} A reference to this vector.
   */
  applyEuler(t) {
    return this.applyQuaternion(sc.setFromEuler(t));
  }
  /**
   * Applies a rotation specified by an axis and an angle to this vector.
   *
   * @param {Vector3} axis - A normalized vector representing the rotation axis.
   * @param {number} angle - The angle in radians.
   * @return {Vector3} A reference to this vector.
   */
  applyAxisAngle(t, e) {
    return this.applyQuaternion(sc.setFromAxisAngle(t, e));
  }
  /**
   * Multiplies this vector with the given 3x3 matrix.
   *
   * @param {Matrix3} m - The 3x3 matrix.
   * @return {Vector3} A reference to this vector.
   */
  applyMatrix3(t) {
    const e = this.x, n = this.y, r = this.z, s = t.elements;
    return this.x = s[0] * e + s[3] * n + s[6] * r, this.y = s[1] * e + s[4] * n + s[7] * r, this.z = s[2] * e + s[5] * n + s[8] * r, this;
  }
  /**
   * Multiplies this vector by the given normal matrix and normalizes
   * the result.
   *
   * @param {Matrix3} m - The normal matrix.
   * @return {Vector3} A reference to this vector.
   */
  applyNormalMatrix(t) {
    return this.applyMatrix3(t).normalize();
  }
  /**
   * Multiplies this vector (with an implicit 1 in the 4th dimension) by m, and
   * divides by perspective.
   *
   * @param {Matrix4} m - The matrix to apply.
   * @return {Vector3} A reference to this vector.
   */
  applyMatrix4(t) {
    const e = this.x, n = this.y, r = this.z, s = t.elements, a = 1 / (s[3] * e + s[7] * n + s[11] * r + s[15]);
    return this.x = (s[0] * e + s[4] * n + s[8] * r + s[12]) * a, this.y = (s[1] * e + s[5] * n + s[9] * r + s[13]) * a, this.z = (s[2] * e + s[6] * n + s[10] * r + s[14]) * a, this;
  }
  /**
   * Applies the given Quaternion to this vector.
   *
   * @param {Quaternion} q - The Quaternion.
   * @return {Vector3} A reference to this vector.
   */
  applyQuaternion(t) {
    const e = this.x, n = this.y, r = this.z, s = t.x, a = t.y, o = t.z, c = t.w, l = 2 * (a * r - o * n), u = 2 * (o * e - s * r), f = 2 * (s * n - a * e);
    return this.x = e + c * l + a * f - o * u, this.y = n + c * u + o * l - s * f, this.z = r + c * f + s * u - a * l, this;
  }
  /**
   * Projects this vector from world space into the camera's normalized
   * device coordinate (NDC) space.
   *
   * @param {Camera} camera - The camera.
   * @return {Vector3} A reference to this vector.
   */
  project(t) {
    return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix);
  }
  /**
   * Unprojects this vector from the camera's normalized device coordinate (NDC)
   * space into world space.
   *
   * @param {Camera} camera - The camera.
   * @return {Vector3} A reference to this vector.
   */
  unproject(t) {
    return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld);
  }
  /**
   * Transforms the direction of this vector by a matrix (the upper left 3 x 3
   * subset of the given 4x4 matrix and then normalizes the result.
   *
   * @param {Matrix4} m - The matrix.
   * @return {Vector3} A reference to this vector.
   */
  transformDirection(t) {
    const e = this.x, n = this.y, r = this.z, s = t.elements;
    return this.x = s[0] * e + s[4] * n + s[8] * r, this.y = s[1] * e + s[5] * n + s[9] * r, this.z = s[2] * e + s[6] * n + s[10] * r, this.normalize();
  }
  /**
   * Divides this instance by the given vector.
   *
   * @param {Vector3} v - The vector to divide.
   * @return {Vector3} A reference to this vector.
   */
  divide(t) {
    return this.x /= t.x, this.y /= t.y, this.z /= t.z, this;
  }
  /**
   * Divides this vector by the given scalar.
   *
   * @param {number} scalar - The scalar to divide.
   * @return {Vector3} A reference to this vector.
   */
  divideScalar(t) {
    return this.multiplyScalar(1 / t);
  }
  /**
   * If this vector's x, y or z value is greater than the given vector's x, y or z
   * value, replace that value with the corresponding min value.
   *
   * @param {Vector3} v - The vector.
   * @return {Vector3} A reference to this vector.
   */
  min(t) {
    return this.x = Math.min(this.x, t.x), this.y = Math.min(this.y, t.y), this.z = Math.min(this.z, t.z), this;
  }
  /**
   * If this vector's x, y or z value is less than the given vector's x, y or z
   * value, replace that value with the corresponding max value.
   *
   * @param {Vector3} v - The vector.
   * @return {Vector3} A reference to this vector.
   */
  max(t) {
    return this.x = Math.max(this.x, t.x), this.y = Math.max(this.y, t.y), this.z = Math.max(this.z, t.z), this;
  }
  /**
   * If this vector's x, y or z value is greater than the max vector's x, y or z
   * value, it is replaced by the corresponding value.
   * If this vector's x, y or z value is less than the min vector's x, y or z value,
   * it is replaced by the corresponding value.
   *
   * @param {Vector3} min - The minimum x, y and z values.
   * @param {Vector3} max - The maximum x, y and z values in the desired range.
   * @return {Vector3} A reference to this vector.
   */
  clamp(t, e) {
    return this.x = Qt(this.x, t.x, e.x), this.y = Qt(this.y, t.y, e.y), this.z = Qt(this.z, t.z, e.z), this;
  }
  /**
   * If this vector's x, y or z values are greater than the max value, they are
   * replaced by the max value.
   * If this vector's x, y or z values are less than the min value, they are
   * replaced by the min value.
   *
   * @param {number} minVal - The minimum value the components will be clamped to.
   * @param {number} maxVal - The maximum value the components will be clamped to.
   * @return {Vector3} A reference to this vector.
   */
  clampScalar(t, e) {
    return this.x = Qt(this.x, t, e), this.y = Qt(this.y, t, e), this.z = Qt(this.z, t, e), this;
  }
  /**
   * If this vector's length is greater than the max value, it is replaced by
   * the max value.
   * If this vector's length is less than the min value, it is replaced by the
   * min value.
   *
   * @param {number} min - The minimum value the vector length will be clamped to.
   * @param {number} max - The maximum value the vector length will be clamped to.
   * @return {Vector3} A reference to this vector.
   */
  clampLength(t, e) {
    const n = this.length();
    return this.divideScalar(n || 1).multiplyScalar(Qt(n, t, e));
  }
  /**
   * The components of this vector are rounded down to the nearest integer value.
   *
   * @return {Vector3} A reference to this vector.
   */
  floor() {
    return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this.z = Math.floor(this.z), this;
  }
  /**
   * The components of this vector are rounded up to the nearest integer value.
   *
   * @return {Vector3} A reference to this vector.
   */
  ceil() {
    return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this.z = Math.ceil(this.z), this;
  }
  /**
   * The components of this vector are rounded to the nearest integer value
   *
   * @return {Vector3} A reference to this vector.
   */
  round() {
    return this.x = Math.round(this.x), this.y = Math.round(this.y), this.z = Math.round(this.z), this;
  }
  /**
   * The components of this vector are rounded towards zero (up if negative,
   * down if positive) to an integer value.
   *
   * @return {Vector3} A reference to this vector.
   */
  roundToZero() {
    return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this.z = Math.trunc(this.z), this;
  }
  /**
   * Inverts this vector - i.e. sets x = -x, y = -y and z = -z.
   *
   * @return {Vector3} A reference to this vector.
   */
  negate() {
    return this.x = -this.x, this.y = -this.y, this.z = -this.z, this;
  }
  /**
   * Calculates the dot product of the given vector with this instance.
   *
   * @param {Vector3} v - The vector to compute the dot product with.
   * @return {number} The result of the dot product.
   */
  dot(t) {
    return this.x * t.x + this.y * t.y + this.z * t.z;
  }
  // TODO lengthSquared?
  /**
   * Computes the square of the Euclidean length (straight-line length) from
   * (0, 0, 0) to (x, y, z). If you are comparing the lengths of vectors, you should
   * compare the length squared instead as it is slightly more efficient to calculate.
   *
   * @return {number} The square length of this vector.
   */
  lengthSq() {
    return this.x * this.x + this.y * this.y + this.z * this.z;
  }
  /**
   * Computes the  Euclidean length (straight-line length) from (0, 0, 0) to (x, y, z).
   *
   * @return {number} The length of this vector.
   */
  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
  }
  /**
   * Computes the Manhattan length of this vector.
   *
   * @return {number} The length of this vector.
   */
  manhattanLength() {
    return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z);
  }
  /**
   * Converts this vector to a unit vector - that is, sets it equal to a vector
   * with the same direction as this one, but with a vector length of `1`.
   *
   * @return {Vector3} A reference to this vector.
   */
  normalize() {
    return this.divideScalar(this.length() || 1);
  }
  /**
   * Sets this vector to a vector with the same direction as this one, but
   * with the specified length.
   *
   * @param {number} length - The new length of this vector.
   * @return {Vector3} A reference to this vector.
   */
  setLength(t) {
    return this.normalize().multiplyScalar(t);
  }
  /**
   * Linearly interpolates between the given vector and this instance, where
   * alpha is the percent distance along the line - alpha = 0 will be this
   * vector, and alpha = 1 will be the given one.
   *
   * @param {Vector3} v - The vector to interpolate towards.
   * @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
   * @return {Vector3} A reference to this vector.
   */
  lerp(t, e) {
    return this.x += (t.x - this.x) * e, this.y += (t.y - this.y) * e, this.z += (t.z - this.z) * e, this;
  }
  /**
   * Linearly interpolates between the given vectors, where alpha is the percent
   * distance along the line - alpha = 0 will be first vector, and alpha = 1 will
   * be the second one. The result is stored in this instance.
   *
   * @param {Vector3} v1 - The first vector.
   * @param {Vector3} v2 - The second vector.
   * @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
   * @return {Vector3} A reference to this vector.
   */
  lerpVectors(t, e, n) {
    return this.x = t.x + (e.x - t.x) * n, this.y = t.y + (e.y - t.y) * n, this.z = t.z + (e.z - t.z) * n, this;
  }
  /**
   * Calculates the cross product of the given vector with this instance.
   *
   * @param {Vector3} v - The vector to compute the cross product with.
   * @return {Vector3} The result of the cross product.
   */
  cross(t) {
    return this.crossVectors(this, t);
  }
  /**
   * Calculates the cross product of the given vectors and stores the result
   * in this instance.
   *
   * @param {Vector3} a - The first vector.
   * @param {Vector3} b - The second vector.
   * @return {Vector3} A reference to this vector.
   */
  crossVectors(t, e) {
    const n = t.x, r = t.y, s = t.z, a = e.x, o = e.y, c = e.z;
    return this.x = r * c - s * o, this.y = s * a - n * c, this.z = n * o - r * a, this;
  }
  /**
   * Projects this vector onto the given one.
   *
   * @param {Vector3} v - The vector to project to.
   * @return {Vector3} A reference to this vector.
   */
  projectOnVector(t) {
    const e = t.lengthSq();
    if (e === 0) return this.set(0, 0, 0);
    const n = t.dot(this) / e;
    return this.copy(t).multiplyScalar(n);
  }
  /**
   * Projects this vector onto a plane by subtracting this
   * vector projected onto the plane's normal from this vector.
   *
   * @param {Vector3} planeNormal - The plane normal.
   * @return {Vector3} A reference to this vector.
   */
  projectOnPlane(t) {
    return ia.copy(this).projectOnVector(t), this.sub(ia);
  }
  /**
   * Reflects this vector off a plane orthogonal to the given normal vector.
   *
   * @param {Vector3} normal - The (normalized) normal vector.
   * @return {Vector3} A reference to this vector.
   */
  reflect(t) {
    return this.sub(ia.copy(t).multiplyScalar(2 * this.dot(t)));
  }
  /**
   * Returns the angle between the given vector and this instance in radians.
   *
   * @param {Vector3} v - The vector to compute the angle with.
   * @return {number} The angle in radians.
   */
  angleTo(t) {
    const e = Math.sqrt(this.lengthSq() * t.lengthSq());
    if (e === 0) return Math.PI / 2;
    const n = this.dot(t) / e;
    return Math.acos(Qt(n, -1, 1));
  }
  /**
   * Computes the distance from the given vector to this instance.
   *
   * @param {Vector3} v - The vector to compute the distance to.
   * @return {number} The distance.
   */
  distanceTo(t) {
    return Math.sqrt(this.distanceToSquared(t));
  }
  /**
   * Computes the squared distance from the given vector to this instance.
   * If you are just comparing the distance with another distance, you should compare
   * the distance squared instead as it is slightly more efficient to calculate.
   *
   * @param {Vector3} v - The vector to compute the squared distance to.
   * @return {number} The squared distance.
   */
  distanceToSquared(t) {
    const e = this.x - t.x, n = this.y - t.y, r = this.z - t.z;
    return e * e + n * n + r * r;
  }
  /**
   * Computes the Manhattan distance from the given vector to this instance.
   *
   * @param {Vector3} v - The vector to compute the Manhattan distance to.
   * @return {number} The Manhattan distance.
   */
  manhattanDistanceTo(t) {
    return Math.abs(this.x - t.x) + Math.abs(this.y - t.y) + Math.abs(this.z - t.z);
  }
  /**
   * Sets the vector components from the given spherical coordinates.
   *
   * @param {Spherical} s - The spherical coordinates.
   * @return {Vector3} A reference to this vector.
   */
  setFromSpherical(t) {
    return this.setFromSphericalCoords(t.radius, t.phi, t.theta);
  }
  /**
   * Sets the vector components from the given spherical coordinates.
   *
   * @param {number} radius - The radius.
   * @param {number} phi - The phi angle in radians.
   * @param {number} theta - The theta angle in radians.
   * @return {Vector3} A reference to this vector.
   */
  setFromSphericalCoords(t, e, n) {
    const r = Math.sin(e) * t;
    return this.x = r * Math.sin(n), this.y = Math.cos(e) * t, this.z = r * Math.cos(n), this;
  }
  /**
   * Sets the vector components from the given cylindrical coordinates.
   *
   * @param {Cylindrical} c - The cylindrical coordinates.
   * @return {Vector3} A reference to this vector.
   */
  setFromCylindrical(t) {
    return this.setFromCylindricalCoords(t.radius, t.theta, t.y);
  }
  /**
   * Sets the vector components from the given cylindrical coordinates.
   *
   * @param {number} radius - The radius.
   * @param {number} theta - The theta angle in radians.
   * @param {number} y - The y value.
   * @return {Vector3} A reference to this vector.
   */
  setFromCylindricalCoords(t, e, n) {
    return this.x = t * Math.sin(e), this.y = n, this.z = t * Math.cos(e), this;
  }
  /**
   * Sets the vector components to the position elements of the
   * given transformation matrix.
   *
   * @param {Matrix4} m - The 4x4 matrix.
   * @return {Vector3} A reference to this vector.
   */
  setFromMatrixPosition(t) {
    const e = t.elements;
    return this.x = e[12], this.y = e[13], this.z = e[14], this;
  }
  /**
   * Sets the vector components to the scale elements of the
   * given transformation matrix.
   *
   * @param {Matrix4} m - The 4x4 matrix.
   * @return {Vector3} A reference to this vector.
   */
  setFromMatrixScale(t) {
    const e = this.setFromMatrixColumn(t, 0).length(), n = this.setFromMatrixColumn(t, 1).length(), r = this.setFromMatrixColumn(t, 2).length();
    return this.x = e, this.y = n, this.z = r, this;
  }
  /**
   * Sets the vector components from the specified matrix column.
   *
   * @param {Matrix4} m - The 4x4 matrix.
   * @param {number} index - The column index.
   * @return {Vector3} A reference to this vector.
   */
  setFromMatrixColumn(t, e) {
    return this.fromArray(t.elements, e * 4);
  }
  /**
   * Sets the vector components from the specified matrix column.
   *
   * @param {Matrix3} m - The 3x3 matrix.
   * @param {number} index - The column index.
   * @return {Vector3} A reference to this vector.
   */
  setFromMatrix3Column(t, e) {
    return this.fromArray(t.elements, e * 3);
  }
  /**
   * Sets the vector components from the given Euler angles.
   *
   * @param {Euler} e - The Euler angles to set.
   * @return {Vector3} A reference to this vector.
   */
  setFromEuler(t) {
    return this.x = t._x, this.y = t._y, this.z = t._z, this;
  }
  /**
   * Sets the vector components from the RGB components of the
   * given color.
   *
   * @param {Color} c - The color to set.
   * @return {Vector3} A reference to this vector.
   */
  setFromColor(t) {
    return this.x = t.r, this.y = t.g, this.z = t.b, this;
  }
  /**
   * Returns `true` if this vector is equal with the given one.
   *
   * @param {Vector3} v - The vector to test for equality.
   * @return {boolean} Whether this vector is equal with the given one.
   */
  equals(t) {
    return t.x === this.x && t.y === this.y && t.z === this.z;
  }
  /**
   * Sets this vector's x value to be `array[ offset ]`, y value to be `array[ offset + 1 ]`
   * and z value to be `array[ offset + 2 ]`.
   *
   * @param {Array<number>} array - An array holding the vector component values.
   * @param {number} [offset=0] - The offset into the array.
   * @return {Vector3} A reference to this vector.
   */
  fromArray(t, e = 0) {
    return this.x = t[e], this.y = t[e + 1], this.z = t[e + 2], this;
  }
  /**
   * Writes the components of this vector to the given array. If no array is provided,
   * the method returns a new instance.
   *
   * @param {Array<number>} [array=[]] - The target array holding the vector components.
   * @param {number} [offset=0] - Index of the first element in the array.
   * @return {Array<number>} The vector components.
   */
  toArray(t = [], e = 0) {
    return t[e] = this.x, t[e + 1] = this.y, t[e + 2] = this.z, t;
  }
  /**
   * Sets the components of this vector from the given buffer attribute.
   *
   * @param {BufferAttribute} attribute - The buffer attribute holding vector data.
   * @param {number} index - The index into the attribute.
   * @return {Vector3} A reference to this vector.
   */
  fromBufferAttribute(t, e) {
    return this.x = t.getX(e), this.y = t.getY(e), this.z = t.getZ(e), this;
  }
  /**
   * Sets each component of this vector to a pseudo-random value between `0` and
   * `1`, excluding `1`.
   *
   * @return {Vector3} A reference to this vector.
   */
  random() {
    return this.x = Math.random(), this.y = Math.random(), this.z = Math.random(), this;
  }
  /**
   * Sets this vector to a uniformly random point on a unit sphere.
   *
   * @return {Vector3} A reference to this vector.
   */
  randomDirection() {
    const t = Math.random() * Math.PI * 2, e = Math.random() * 2 - 1, n = Math.sqrt(1 - e * e);
    return this.x = n * Math.cos(t), this.y = e, this.z = n * Math.sin(t), this;
  }
  *[Symbol.iterator]() {
    yield this.x, yield this.y, yield this.z;
  }
}
const ia = /* @__PURE__ */ new W(), sc = /* @__PURE__ */ new es();
class Kt {
  /**
   * Constructs a new 3x3 matrix. The arguments are supposed to be
   * in row-major order. If no arguments are provided, the constructor
   * initializes the matrix as an identity matrix.
   *
   * @param {number} [n11] - 1-1 matrix element.
   * @param {number} [n12] - 1-2 matrix element.
   * @param {number} [n13] - 1-3 matrix element.
   * @param {number} [n21] - 2-1 matrix element.
   * @param {number} [n22] - 2-2 matrix element.
   * @param {number} [n23] - 2-3 matrix element.
   * @param {number} [n31] - 3-1 matrix element.
   * @param {number} [n32] - 3-2 matrix element.
   * @param {number} [n33] - 3-3 matrix element.
   */
  constructor(t, e, n, r, s, a, o, c, l) {
    Kt.prototype.isMatrix3 = !0, this.elements = [
      1,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      1
    ], t !== void 0 && this.set(t, e, n, r, s, a, o, c, l);
  }
  /**
   * Sets the elements of the matrix.The arguments are supposed to be
   * in row-major order.
   *
   * @param {number} [n11] - 1-1 matrix element.
   * @param {number} [n12] - 1-2 matrix element.
   * @param {number} [n13] - 1-3 matrix element.
   * @param {number} [n21] - 2-1 matrix element.
   * @param {number} [n22] - 2-2 matrix element.
   * @param {number} [n23] - 2-3 matrix element.
   * @param {number} [n31] - 3-1 matrix element.
   * @param {number} [n32] - 3-2 matrix element.
   * @param {number} [n33] - 3-3 matrix element.
   * @return {Matrix3} A reference to this matrix.
   */
  set(t, e, n, r, s, a, o, c, l) {
    const u = this.elements;
    return u[0] = t, u[1] = r, u[2] = o, u[3] = e, u[4] = s, u[5] = c, u[6] = n, u[7] = a, u[8] = l, this;
  }
  /**
   * Sets this matrix to the 3x3 identity matrix.
   *
   * @return {Matrix3} A reference to this matrix.
   */
  identity() {
    return this.set(
      1,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Copies the values of the given matrix to this instance.
   *
   * @param {Matrix3} m - The matrix to copy.
   * @return {Matrix3} A reference to this matrix.
   */
  copy(t) {
    const e = this.elements, n = t.elements;
    return e[0] = n[0], e[1] = n[1], e[2] = n[2], e[3] = n[3], e[4] = n[4], e[5] = n[5], e[6] = n[6], e[7] = n[7], e[8] = n[8], this;
  }
  /**
   * Extracts the basis of this matrix into the three axis vectors provided.
   *
   * @param {Vector3} xAxis - The basis's x axis.
   * @param {Vector3} yAxis - The basis's y axis.
   * @param {Vector3} zAxis - The basis's z axis.
   * @return {Matrix3} A reference to this matrix.
   */
  extractBasis(t, e, n) {
    return t.setFromMatrix3Column(this, 0), e.setFromMatrix3Column(this, 1), n.setFromMatrix3Column(this, 2), this;
  }
  /**
   * Set this matrix to the upper 3x3 matrix of the given 4x4 matrix.
   *
   * @param {Matrix4} m - The 4x4 matrix.
   * @return {Matrix3} A reference to this matrix.
   */
  setFromMatrix4(t) {
    const e = t.elements;
    return this.set(
      e[0],
      e[4],
      e[8],
      e[1],
      e[5],
      e[9],
      e[2],
      e[6],
      e[10]
    ), this;
  }
  /**
   * Post-multiplies this matrix by the given 3x3 matrix.
   *
   * @param {Matrix3} m - The matrix to multiply with.
   * @return {Matrix3} A reference to this matrix.
   */
  multiply(t) {
    return this.multiplyMatrices(this, t);
  }
  /**
   * Pre-multiplies this matrix by the given 3x3 matrix.
   *
   * @param {Matrix3} m - The matrix to multiply with.
   * @return {Matrix3} A reference to this matrix.
   */
  premultiply(t) {
    return this.multiplyMatrices(t, this);
  }
  /**
   * Multiples the given 3x3 matrices and stores the result
   * in this matrix.
   *
   * @param {Matrix3} a - The first matrix.
   * @param {Matrix3} b - The second matrix.
   * @return {Matrix3} A reference to this matrix.
   */
  multiplyMatrices(t, e) {
    const n = t.elements, r = e.elements, s = this.elements, a = n[0], o = n[3], c = n[6], l = n[1], u = n[4], f = n[7], d = n[2], p = n[5], _ = n[8], y = r[0], g = r[3], m = r[6], b = r[1], T = r[4], E = r[7], h = r[2], v = r[5], x = r[8];
    return s[0] = a * y + o * b + c * h, s[3] = a * g + o * T + c * v, s[6] = a * m + o * E + c * x, s[1] = l * y + u * b + f * h, s[4] = l * g + u * T + f * v, s[7] = l * m + u * E + f * x, s[2] = d * y + p * b + _ * h, s[5] = d * g + p * T + _ * v, s[8] = d * m + p * E + _ * x, this;
  }
  /**
   * Multiplies every component of the matrix by the given scalar.
   *
   * @param {number} s - The scalar.
   * @return {Matrix3} A reference to this matrix.
   */
  multiplyScalar(t) {
    const e = this.elements;
    return e[0] *= t, e[3] *= t, e[6] *= t, e[1] *= t, e[4] *= t, e[7] *= t, e[2] *= t, e[5] *= t, e[8] *= t, this;
  }
  /**
   * Computes and returns the determinant of this matrix.
   *
   * @return {number} The determinant.
   */
  determinant() {
    const t = this.elements, e = t[0], n = t[1], r = t[2], s = t[3], a = t[4], o = t[5], c = t[6], l = t[7], u = t[8];
    return e * a * u - e * o * l - n * s * u + n * o * c + r * s * l - r * a * c;
  }
  /**
   * Inverts this matrix, using the [analytic method]{@link https://en.wikipedia.org/wiki/Invertible_matrix#Analytic_solution}.
   * You can not invert with a determinant of zero. If you attempt this, the method produces
   * a zero matrix instead.
   *
   * @return {Matrix3} A reference to this matrix.
   */
  invert() {
    const t = this.elements, e = t[0], n = t[1], r = t[2], s = t[3], a = t[4], o = t[5], c = t[6], l = t[7], u = t[8], f = u * a - o * l, d = o * c - u * s, p = l * s - a * c, _ = e * f + n * d + r * p;
    if (_ === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0);
    const y = 1 / _;
    return t[0] = f * y, t[1] = (r * l - u * n) * y, t[2] = (o * n - r * a) * y, t[3] = d * y, t[4] = (u * e - r * c) * y, t[5] = (r * s - o * e) * y, t[6] = p * y, t[7] = (n * c - l * e) * y, t[8] = (a * e - n * s) * y, this;
  }
  /**
   * Transposes this matrix in place.
   *
   * @return {Matrix3} A reference to this matrix.
   */
  transpose() {
    let t;
    const e = this.elements;
    return t = e[1], e[1] = e[3], e[3] = t, t = e[2], e[2] = e[6], e[6] = t, t = e[5], e[5] = e[7], e[7] = t, this;
  }
  /**
   * Computes the normal matrix which is the inverse transpose of the upper
   * left 3x3 portion of the given 4x4 matrix.
   *
   * @param {Matrix4} matrix4 - The 4x4 matrix.
   * @return {Matrix3} A reference to this matrix.
   */
  getNormalMatrix(t) {
    return this.setFromMatrix4(t).invert().transpose();
  }
  /**
   * Transposes this matrix into the supplied array, and returns itself unchanged.
   *
   * @param {Array<number>} r - An array to store the transposed matrix elements.
   * @return {Matrix3} A reference to this matrix.
   */
  transposeIntoArray(t) {
    const e = this.elements;
    return t[0] = e[0], t[1] = e[3], t[2] = e[6], t[3] = e[1], t[4] = e[4], t[5] = e[7], t[6] = e[2], t[7] = e[5], t[8] = e[8], this;
  }
  /**
   * Sets the UV transform matrix from offset, repeat, rotation, and center.
   *
   * @param {number} tx - Offset x.
   * @param {number} ty - Offset y.
   * @param {number} sx - Repeat x.
   * @param {number} sy - Repeat y.
   * @param {number} rotation - Rotation, in radians. Positive values rotate counterclockwise.
   * @param {number} cx - Center x of rotation.
   * @param {number} cy - Center y of rotation
   * @return {Matrix3} A reference to this matrix.
   */
  setUvTransform(t, e, n, r, s, a, o) {
    const c = Math.cos(s), l = Math.sin(s);
    return this.set(
      n * c,
      n * l,
      -n * (c * a + l * o) + a + t,
      -r * l,
      r * c,
      -r * (-l * a + c * o) + o + e,
      0,
      0,
      1
    ), this;
  }
  /**
   * Scales this matrix with the given scalar values.
   *
   * @param {number} sx - The amount to scale in the X axis.
   * @param {number} sy - The amount to scale in the Y axis.
   * @return {Matrix3} A reference to this matrix.
   */
  scale(t, e) {
    return this.premultiply(ra.makeScale(t, e)), this;
  }
  /**
   * Rotates this matrix by the given angle.
   *
   * @param {number} theta - The rotation in radians.
   * @return {Matrix3} A reference to this matrix.
   */
  rotate(t) {
    return this.premultiply(ra.makeRotation(-t)), this;
  }
  /**
   * Translates this matrix by the given scalar values.
   *
   * @param {number} tx - The amount to translate in the X axis.
   * @param {number} ty - The amount to translate in the Y axis.
   * @return {Matrix3} A reference to this matrix.
   */
  translate(t, e) {
    return this.premultiply(ra.makeTranslation(t, e)), this;
  }
  // for 2D Transforms
  /**
   * Sets this matrix as a 2D translation transform.
   *
   * @param {number|Vector2} x - The amount to translate in the X axis or alternatively a translation vector.
   * @param {number} y - The amount to translate in the Y axis.
   * @return {Matrix3} A reference to this matrix.
   */
  makeTranslation(t, e) {
    return t.isVector2 ? this.set(
      1,
      0,
      t.x,
      0,
      1,
      t.y,
      0,
      0,
      1
    ) : this.set(
      1,
      0,
      t,
      0,
      1,
      e,
      0,
      0,
      1
    ), this;
  }
  /**
   * Sets this matrix as a 2D rotational transformation.
   *
   * @param {number} theta - The rotation in radians.
   * @return {Matrix3} A reference to this matrix.
   */
  makeRotation(t) {
    const e = Math.cos(t), n = Math.sin(t);
    return this.set(
      e,
      -n,
      0,
      n,
      e,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Sets this matrix as a 2D scale transform.
   *
   * @param {number} x - The amount to scale in the X axis.
   * @param {number} y - The amount to scale in the Y axis.
   * @return {Matrix3} A reference to this matrix.
   */
  makeScale(t, e) {
    return this.set(
      t,
      0,
      0,
      0,
      e,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Returns `true` if this matrix is equal with the given one.
   *
   * @param {Matrix3} matrix - The matrix to test for equality.
   * @return {boolean} Whether this matrix is equal with the given one.
   */
  equals(t) {
    const e = this.elements, n = t.elements;
    for (let r = 0; r < 9; r++)
      if (e[r] !== n[r]) return !1;
    return !0;
  }
  /**
   * Sets the elements of the matrix from the given array.
   *
   * @param {Array<number>} array - The matrix elements in column-major order.
   * @param {number} [offset=0] - Index of the first element in the array.
   * @return {Matrix3} A reference to this matrix.
   */
  fromArray(t, e = 0) {
    for (let n = 0; n < 9; n++)
      this.elements[n] = t[n + e];
    return this;
  }
  /**
   * Writes the elements of this matrix to the given array. If no array is provided,
   * the method returns a new instance.
   *
   * @param {Array<number>} [array=[]] - The target array holding the matrix elements in column-major order.
   * @param {number} [offset=0] - Index of the first element in the array.
   * @return {Array<number>} The matrix elements in column-major order.
   */
  toArray(t = [], e = 0) {
    const n = this.elements;
    return t[e] = n[0], t[e + 1] = n[1], t[e + 2] = n[2], t[e + 3] = n[3], t[e + 4] = n[4], t[e + 5] = n[5], t[e + 6] = n[6], t[e + 7] = n[7], t[e + 8] = n[8], t;
  }
  /**
   * Returns a matrix with copied values from this instance.
   *
   * @return {Matrix3} A clone of this instance.
   */
  clone() {
    return new this.constructor().fromArray(this.elements);
  }
}
const ra = /* @__PURE__ */ new Kt();
function xl(i) {
  for (let t = i.length - 1; t >= 0; --t)
    if (i[t] >= 65535) return !0;
  return !1;
}
function Hs(i) {
  return document.createElementNS("http://www.w3.org/1999/xhtml", i);
}
function nh() {
  const i = Hs("canvas");
  return i.style.display = "block", i;
}
const ac = {};
function qr(i) {
  i in ac || (ac[i] = !0, console.warn(i));
}
function ih(i, t, e) {
  return new Promise(function(n, r) {
    function s() {
      switch (i.clientWaitSync(t, i.SYNC_FLUSH_COMMANDS_BIT, 0)) {
        case i.WAIT_FAILED:
          r();
          break;
        case i.TIMEOUT_EXPIRED:
          setTimeout(s, e);
          break;
        default:
          n();
      }
    }
    setTimeout(s, e);
  });
}
const oc = /* @__PURE__ */ new Kt().set(
  0.4123908,
  0.3575843,
  0.1804808,
  0.212639,
  0.7151687,
  0.0721923,
  0.0193308,
  0.1191948,
  0.9505322
), cc = /* @__PURE__ */ new Kt().set(
  3.2409699,
  -1.5373832,
  -0.4986108,
  -0.9692436,
  1.8759675,
  0.0415551,
  0.0556301,
  -0.203977,
  1.0569715
);
function rh() {
  const i = {
    enabled: !0,
    workingColorSpace: fr,
    /**
     * Implementations of supported color spaces.
     *
     * Required:
     *	- primaries: chromaticity coordinates [ rx ry gx gy bx by ]
     *	- whitePoint: reference white [ x y ]
     *	- transfer: transfer function (pre-defined)
     *	- toXYZ: Matrix3 RGB to XYZ transform
     *	- fromXYZ: Matrix3 XYZ to RGB transform
     *	- luminanceCoefficients: RGB luminance coefficients
     *
     * Optional:
     *  - outputColorSpaceConfig: { drawingBufferColorSpace: ColorSpace, toneMappingMode: 'extended' | 'standard' }
     *  - workingColorSpaceConfig: { unpackColorSpace: ColorSpace }
     *
     * Reference:
     * - https://www.russellcottrell.com/photo/matrixCalculator.htm
     */
    spaces: {},
    convert: function(r, s, a) {
      return this.enabled === !1 || s === a || !s || !a || (this.spaces[s].transfer === le && (r.r = Hn(r.r), r.g = Hn(r.g), r.b = Hn(r.b)), this.spaces[s].primaries !== this.spaces[a].primaries && (r.applyMatrix3(this.spaces[s].toXYZ), r.applyMatrix3(this.spaces[a].fromXYZ)), this.spaces[a].transfer === le && (r.r = cr(r.r), r.g = cr(r.g), r.b = cr(r.b))), r;
    },
    workingToColorSpace: function(r, s) {
      return this.convert(r, this.workingColorSpace, s);
    },
    colorSpaceToWorking: function(r, s) {
      return this.convert(r, s, this.workingColorSpace);
    },
    getPrimaries: function(r) {
      return this.spaces[r].primaries;
    },
    getTransfer: function(r) {
      return r === ei ? zs : this.spaces[r].transfer;
    },
    getToneMappingMode: function(r) {
      return this.spaces[r].outputColorSpaceConfig.toneMappingMode || "standard";
    },
    getLuminanceCoefficients: function(r, s = this.workingColorSpace) {
      return r.fromArray(this.spaces[s].luminanceCoefficients);
    },
    define: function(r) {
      Object.assign(this.spaces, r);
    },
    // Internal APIs
    _getMatrix: function(r, s, a) {
      return r.copy(this.spaces[s].toXYZ).multiply(this.spaces[a].fromXYZ);
    },
    _getDrawingBufferColorSpace: function(r) {
      return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace;
    },
    _getUnpackColorSpace: function(r = this.workingColorSpace) {
      return this.spaces[r].workingColorSpaceConfig.unpackColorSpace;
    },
    // Deprecated
    fromWorkingColorSpace: function(r, s) {
      return qr("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."), i.workingToColorSpace(r, s);
    },
    toWorkingColorSpace: function(r, s) {
      return qr("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."), i.colorSpaceToWorking(r, s);
    }
  }, t = [0.64, 0.33, 0.3, 0.6, 0.15, 0.06], e = [0.2126, 0.7152, 0.0722], n = [0.3127, 0.329];
  return i.define({
    [fr]: {
      primaries: t,
      whitePoint: n,
      transfer: zs,
      toXYZ: oc,
      fromXYZ: cc,
      luminanceCoefficients: e,
      workingColorSpaceConfig: { unpackColorSpace: ke },
      outputColorSpaceConfig: { drawingBufferColorSpace: ke }
    },
    [ke]: {
      primaries: t,
      whitePoint: n,
      transfer: le,
      toXYZ: oc,
      fromXYZ: cc,
      luminanceCoefficients: e,
      outputColorSpaceConfig: { drawingBufferColorSpace: ke }
    }
  }), i;
}
const se = /* @__PURE__ */ rh();
function Hn(i) {
  return i < 0.04045 ? i * 0.0773993808 : Math.pow(i * 0.9478672986 + 0.0521327014, 2.4);
}
function cr(i) {
  return i < 31308e-7 ? i * 12.92 : 1.055 * Math.pow(i, 0.41666) - 0.055;
}
let Gi;
class sh {
  /**
   * Returns a data URI containing a representation of the given image.
   *
   * @param {(HTMLImageElement|HTMLCanvasElement)} image - The image object.
   * @param {string} [type='image/png'] - Indicates the image format.
   * @return {string} The data URI.
   */
  static getDataURL(t, e = "image/png") {
    if (/^data:/i.test(t.src) || typeof HTMLCanvasElement > "u")
      return t.src;
    let n;
    if (t instanceof HTMLCanvasElement)
      n = t;
    else {
      Gi === void 0 && (Gi = Hs("canvas")), Gi.width = t.width, Gi.height = t.height;
      const r = Gi.getContext("2d");
      t instanceof ImageData ? r.putImageData(t, 0, 0) : r.drawImage(t, 0, 0, t.width, t.height), n = Gi;
    }
    return n.toDataURL(e);
  }
  /**
   * Converts the given sRGB image data to linear color space.
   *
   * @param {(HTMLImageElement|HTMLCanvasElement|ImageBitmap|Object)} image - The image object.
   * @return {HTMLCanvasElement|Object} The converted image.
   */
  static sRGBToLinear(t) {
    if (typeof HTMLImageElement < "u" && t instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && t instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && t instanceof ImageBitmap) {
      const e = Hs("canvas");
      e.width = t.width, e.height = t.height;
      const n = e.getContext("2d");
      n.drawImage(t, 0, 0, t.width, t.height);
      const r = n.getImageData(0, 0, t.width, t.height), s = r.data;
      for (let a = 0; a < s.length; a++)
        s[a] = Hn(s[a] / 255) * 255;
      return n.putImageData(r, 0, 0), e;
    } else if (t.data) {
      const e = t.data.slice(0);
      for (let n = 0; n < e.length; n++)
        e instanceof Uint8Array || e instanceof Uint8ClampedArray ? e[n] = Math.floor(Hn(e[n] / 255) * 255) : e[n] = Hn(e[n]);
      return {
        data: e,
        width: t.width,
        height: t.height
      };
    } else
      return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."), t;
  }
}
let ah = 0;
class Ho {
  /**
   * Constructs a new video texture.
   *
   * @param {any} [data=null] - The data definition of a texture.
   */
  constructor(t = null) {
    this.isSource = !0, Object.defineProperty(this, "id", { value: ah++ }), this.uuid = ts(), this.data = t, this.dataReady = !0, this.version = 0;
  }
  /**
   * Returns the dimensions of the source into the given target vector.
   *
   * @param {(Vector2|Vector3)} target - The target object the result is written into.
   * @return {(Vector2|Vector3)} The dimensions of the source.
   */
  getSize(t) {
    const e = this.data;
    return typeof HTMLVideoElement < "u" && e instanceof HTMLVideoElement ? t.set(e.videoWidth, e.videoHeight, 0) : e instanceof VideoFrame ? t.set(e.displayHeight, e.displayWidth, 0) : e !== null ? t.set(e.width, e.height, e.depth || 0) : t.set(0, 0, 0), t;
  }
  /**
   * When the property is set to `true`, the engine allocates the memory
   * for the texture (if necessary) and triggers the actual texture upload
   * to the GPU next time the source is used.
   *
   * @type {boolean}
   * @default false
   * @param {boolean} value
   */
  set needsUpdate(t) {
    t === !0 && this.version++;
  }
  /**
   * Serializes the source into JSON.
   *
   * @param {?(Object|string)} meta - An optional value holding meta information about the serialization.
   * @return {Object} A JSON object representing the serialized source.
   * @see {@link ObjectLoader#parse}
   */
  toJSON(t) {
    const e = t === void 0 || typeof t == "string";
    if (!e && t.images[this.uuid] !== void 0)
      return t.images[this.uuid];
    const n = {
      uuid: this.uuid,
      url: ""
    }, r = this.data;
    if (r !== null) {
      let s;
      if (Array.isArray(r)) {
        s = [];
        for (let a = 0, o = r.length; a < o; a++)
          r[a].isDataTexture ? s.push(sa(r[a].image)) : s.push(sa(r[a]));
      } else
        s = sa(r);
      n.url = s;
    }
    return e || (t.images[this.uuid] = n), n;
  }
}
function sa(i) {
  return typeof HTMLImageElement < "u" && i instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && i instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && i instanceof ImageBitmap ? sh.getDataURL(i) : i.data ? {
    data: Array.from(i.data),
    width: i.width,
    height: i.height,
    type: i.data.constructor.name
  } : (console.warn("THREE.Texture: Unable to serialize Texture."), {});
}
let oh = 0;
const aa = /* @__PURE__ */ new W();
class Ue extends xr {
  /**
   * Constructs a new texture.
   *
   * @param {?Object} [image=Texture.DEFAULT_IMAGE] - The image holding the texture data.
   * @param {number} [mapping=Texture.DEFAULT_MAPPING] - The texture mapping.
   * @param {number} [wrapS=ClampToEdgeWrapping] - The wrapS value.
   * @param {number} [wrapT=ClampToEdgeWrapping] - The wrapT value.
   * @param {number} [magFilter=LinearFilter] - The mag filter value.
   * @param {number} [minFilter=LinearMipmapLinearFilter] - The min filter value.
   * @param {number} [format=RGBAFormat] - The texture format.
   * @param {number} [type=UnsignedByteType] - The texture type.
   * @param {number} [anisotropy=Texture.DEFAULT_ANISOTROPY] - The anisotropy value.
   * @param {string} [colorSpace=NoColorSpace] - The color space.
   */
  constructor(t = Ue.DEFAULT_IMAGE, e = Ue.DEFAULT_MAPPING, n = Ri, r = Ri, s = En, a = Ci, o = _n, c = Gn, l = Ue.DEFAULT_ANISOTROPY, u = ei) {
    super(), this.isTexture = !0, Object.defineProperty(this, "id", { value: oh++ }), this.uuid = ts(), this.name = "", this.source = new Ho(t), this.mipmaps = [], this.mapping = e, this.channel = 0, this.wrapS = n, this.wrapT = r, this.magFilter = s, this.minFilter = a, this.anisotropy = l, this.format = o, this.internalFormat = null, this.type = c, this.offset = new qt(0, 0), this.repeat = new qt(1, 1), this.center = new qt(0, 0), this.rotation = 0, this.matrixAutoUpdate = !0, this.matrix = new Kt(), this.generateMipmaps = !0, this.premultiplyAlpha = !1, this.flipY = !0, this.unpackAlignment = 4, this.colorSpace = u, this.userData = {}, this.updateRanges = [], this.version = 0, this.onUpdate = null, this.renderTarget = null, this.isRenderTargetTexture = !1, this.isArrayTexture = !!(t && t.depth && t.depth > 1), this.pmremVersion = 0;
  }
  /**
   * The width of the texture in pixels.
   */
  get width() {
    return this.source.getSize(aa).x;
  }
  /**
   * The height of the texture in pixels.
   */
  get height() {
    return this.source.getSize(aa).y;
  }
  /**
   * The depth of the texture in pixels.
   */
  get depth() {
    return this.source.getSize(aa).z;
  }
  /**
   * The image object holding the texture data.
   *
   * @type {?Object}
   */
  get image() {
    return this.source.data;
  }
  set image(t = null) {
    this.source.data = t;
  }
  /**
   * Updates the texture transformation matrix from the from the properties {@link Texture#offset},
   * {@link Texture#repeat}, {@link Texture#rotation}, and {@link Texture#center}.
   */
  updateMatrix() {
    this.matrix.setUvTransform(this.offset.x, this.offset.y, this.repeat.x, this.repeat.y, this.rotation, this.center.x, this.center.y);
  }
  /**
   * Adds a range of data in the data texture to be updated on the GPU.
   *
   * @param {number} start - Position at which to start update.
   * @param {number} count - The number of components to update.
   */
  addUpdateRange(t, e) {
    this.updateRanges.push({ start: t, count: e });
  }
  /**
   * Clears the update ranges.
   */
  clearUpdateRanges() {
    this.updateRanges.length = 0;
  }
  /**
   * Returns a new texture with copied values from this instance.
   *
   * @return {Texture} A clone of this instance.
   */
  clone() {
    return new this.constructor().copy(this);
  }
  /**
   * Copies the values of the given texture to this instance.
   *
   * @param {Texture} source - The texture to copy.
   * @return {Texture} A reference to this instance.
   */
  copy(t) {
    return this.name = t.name, this.source = t.source, this.mipmaps = t.mipmaps.slice(0), this.mapping = t.mapping, this.channel = t.channel, this.wrapS = t.wrapS, this.wrapT = t.wrapT, this.magFilter = t.magFilter, this.minFilter = t.minFilter, this.anisotropy = t.anisotropy, this.format = t.format, this.internalFormat = t.internalFormat, this.type = t.type, this.offset.copy(t.offset), this.repeat.copy(t.repeat), this.center.copy(t.center), this.rotation = t.rotation, this.matrixAutoUpdate = t.matrixAutoUpdate, this.matrix.copy(t.matrix), this.generateMipmaps = t.generateMipmaps, this.premultiplyAlpha = t.premultiplyAlpha, this.flipY = t.flipY, this.unpackAlignment = t.unpackAlignment, this.colorSpace = t.colorSpace, this.renderTarget = t.renderTarget, this.isRenderTargetTexture = t.isRenderTargetTexture, this.isArrayTexture = t.isArrayTexture, this.userData = JSON.parse(JSON.stringify(t.userData)), this.needsUpdate = !0, this;
  }
  /**
   * Sets this texture's properties based on `values`.
   * @param {Object} values - A container with texture parameters.
   */
  setValues(t) {
    for (const e in t) {
      const n = t[e];
      if (n === void 0) {
        console.warn(`THREE.Texture.setValues(): parameter '${e}' has value of undefined.`);
        continue;
      }
      const r = this[e];
      if (r === void 0) {
        console.warn(`THREE.Texture.setValues(): property '${e}' does not exist.`);
        continue;
      }
      r && n && r.isVector2 && n.isVector2 || r && n && r.isVector3 && n.isVector3 || r && n && r.isMatrix3 && n.isMatrix3 ? r.copy(n) : this[e] = n;
    }
  }
  /**
   * Serializes the texture into JSON.
   *
   * @param {?(Object|string)} meta - An optional value holding meta information about the serialization.
   * @return {Object} A JSON object representing the serialized texture.
   * @see {@link ObjectLoader#parse}
   */
  toJSON(t) {
    const e = t === void 0 || typeof t == "string";
    if (!e && t.textures[this.uuid] !== void 0)
      return t.textures[this.uuid];
    const n = {
      metadata: {
        version: 4.7,
        type: "Texture",
        generator: "Texture.toJSON"
      },
      uuid: this.uuid,
      name: this.name,
      image: this.source.toJSON(t).uuid,
      mapping: this.mapping,
      channel: this.channel,
      repeat: [this.repeat.x, this.repeat.y],
      offset: [this.offset.x, this.offset.y],
      center: [this.center.x, this.center.y],
      rotation: this.rotation,
      wrap: [this.wrapS, this.wrapT],
      format: this.format,
      internalFormat: this.internalFormat,
      type: this.type,
      colorSpace: this.colorSpace,
      minFilter: this.minFilter,
      magFilter: this.magFilter,
      anisotropy: this.anisotropy,
      flipY: this.flipY,
      generateMipmaps: this.generateMipmaps,
      premultiplyAlpha: this.premultiplyAlpha,
      unpackAlignment: this.unpackAlignment
    };
    return Object.keys(this.userData).length > 0 && (n.userData = this.userData), e || (t.textures[this.uuid] = n), n;
  }
  /**
   * Frees the GPU-related resources allocated by this instance. Call this
   * method whenever this instance is no longer used in your app.
   *
   * @fires Texture#dispose
   */
  dispose() {
    this.dispatchEvent({ type: "dispose" });
  }
  /**
   * Transforms the given uv vector with the textures uv transformation matrix.
   *
   * @param {Vector2} uv - The uv vector.
   * @return {Vector2} The transformed uv vector.
   */
  transformUv(t) {
    if (this.mapping !== ul) return t;
    if (t.applyMatrix3(this.matrix), t.x < 0 || t.x > 1)
      switch (this.wrapS) {
        case Ka:
          t.x = t.x - Math.floor(t.x);
          break;
        case Ri:
          t.x = t.x < 0 ? 0 : 1;
          break;
        case Bs:
          Math.abs(Math.floor(t.x) % 2) === 1 ? t.x = Math.ceil(t.x) - t.x : t.x = t.x - Math.floor(t.x);
          break;
      }
    if (t.y < 0 || t.y > 1)
      switch (this.wrapT) {
        case Ka:
          t.y = t.y - Math.floor(t.y);
          break;
        case Ri:
          t.y = t.y < 0 ? 0 : 1;
          break;
        case Bs:
          Math.abs(Math.floor(t.y) % 2) === 1 ? t.y = Math.ceil(t.y) - t.y : t.y = t.y - Math.floor(t.y);
          break;
      }
    return this.flipY && (t.y = 1 - t.y), t;
  }
  /**
   * Setting this property to `true` indicates the engine the texture
   * must be updated in the next render. This triggers a texture upload
   * to the GPU and ensures correct texture parameter configuration.
   *
   * @type {boolean}
   * @default false
   * @param {boolean} value
   */
  set needsUpdate(t) {
    t === !0 && (this.version++, this.source.needsUpdate = !0);
  }
  /**
   * Setting this property to `true` indicates the engine the PMREM
   * must be regenerated.
   *
   * @type {boolean}
   * @default false
   * @param {boolean} value
   */
  set needsPMREMUpdate(t) {
    t === !0 && this.pmremVersion++;
  }
}
Ue.DEFAULT_IMAGE = null;
Ue.DEFAULT_MAPPING = ul;
Ue.DEFAULT_ANISOTROPY = 1;
class xe {
  /**
   * Constructs a new 4D vector.
   *
   * @param {number} [x=0] - The x value of this vector.
   * @param {number} [y=0] - The y value of this vector.
   * @param {number} [z=0] - The z value of this vector.
   * @param {number} [w=1] - The w value of this vector.
   */
  constructor(t = 0, e = 0, n = 0, r = 1) {
    xe.prototype.isVector4 = !0, this.x = t, this.y = e, this.z = n, this.w = r;
  }
  /**
   * Alias for {@link Vector4#z}.
   *
   * @type {number}
   */
  get width() {
    return this.z;
  }
  set width(t) {
    this.z = t;
  }
  /**
   * Alias for {@link Vector4#w}.
   *
   * @type {number}
   */
  get height() {
    return this.w;
  }
  set height(t) {
    this.w = t;
  }
  /**
   * Sets the vector components.
   *
   * @param {number} x - The value of the x component.
   * @param {number} y - The value of the y component.
   * @param {number} z - The value of the z component.
   * @param {number} w - The value of the w component.
   * @return {Vector4} A reference to this vector.
   */
  set(t, e, n, r) {
    return this.x = t, this.y = e, this.z = n, this.w = r, this;
  }
  /**
   * Sets the vector components to the same value.
   *
   * @param {number} scalar - The value to set for all vector components.
   * @return {Vector4} A reference to this vector.
   */
  setScalar(t) {
    return this.x = t, this.y = t, this.z = t, this.w = t, this;
  }
  /**
   * Sets the vector's x component to the given value
   *
   * @param {number} x - The value to set.
   * @return {Vector4} A reference to this vector.
   */
  setX(t) {
    return this.x = t, this;
  }
  /**
   * Sets the vector's y component to the given value
   *
   * @param {number} y - The value to set.
   * @return {Vector4} A reference to this vector.
   */
  setY(t) {
    return this.y = t, this;
  }
  /**
   * Sets the vector's z component to the given value
   *
   * @param {number} z - The value to set.
   * @return {Vector4} A reference to this vector.
   */
  setZ(t) {
    return this.z = t, this;
  }
  /**
   * Sets the vector's w component to the given value
   *
   * @param {number} w - The value to set.
   * @return {Vector4} A reference to this vector.
   */
  setW(t) {
    return this.w = t, this;
  }
  /**
   * Allows to set a vector component with an index.
   *
   * @param {number} index - The component index. `0` equals to x, `1` equals to y,
   * `2` equals to z, `3` equals to w.
   * @param {number} value - The value to set.
   * @return {Vector4} A reference to this vector.
   */
  setComponent(t, e) {
    switch (t) {
      case 0:
        this.x = e;
        break;
      case 1:
        this.y = e;
        break;
      case 2:
        this.z = e;
        break;
      case 3:
        this.w = e;
        break;
      default:
        throw new Error("index is out of range: " + t);
    }
    return this;
  }
  /**
   * Returns the value of the vector component which matches the given index.
   *
   * @param {number} index - The component index. `0` equals to x, `1` equals to y,
   * `2` equals to z, `3` equals to w.
   * @return {number} A vector component value.
   */
  getComponent(t) {
    switch (t) {
      case 0:
        return this.x;
      case 1:
        return this.y;
      case 2:
        return this.z;
      case 3:
        return this.w;
      default:
        throw new Error("index is out of range: " + t);
    }
  }
  /**
   * Returns a new vector with copied values from this instance.
   *
   * @return {Vector4} A clone of this instance.
   */
  clone() {
    return new this.constructor(this.x, this.y, this.z, this.w);
  }
  /**
   * Copies the values of the given vector to this instance.
   *
   * @param {Vector3|Vector4} v - The vector to copy.
   * @return {Vector4} A reference to this vector.
   */
  copy(t) {
    return this.x = t.x, this.y = t.y, this.z = t.z, this.w = t.w !== void 0 ? t.w : 1, this;
  }
  /**
   * Adds the given vector to this instance.
   *
   * @param {Vector4} v - The vector to add.
   * @return {Vector4} A reference to this vector.
   */
  add(t) {
    return this.x += t.x, this.y += t.y, this.z += t.z, this.w += t.w, this;
  }
  /**
   * Adds the given scalar value to all components of this instance.
   *
   * @param {number} s - The scalar to add.
   * @return {Vector4} A reference to this vector.
   */
  addScalar(t) {
    return this.x += t, this.y += t, this.z += t, this.w += t, this;
  }
  /**
   * Adds the given vectors and stores the result in this instance.
   *
   * @param {Vector4} a - The first vector.
   * @param {Vector4} b - The second vector.
   * @return {Vector4} A reference to this vector.
   */
  addVectors(t, e) {
    return this.x = t.x + e.x, this.y = t.y + e.y, this.z = t.z + e.z, this.w = t.w + e.w, this;
  }
  /**
   * Adds the given vector scaled by the given factor to this instance.
   *
   * @param {Vector4} v - The vector.
   * @param {number} s - The factor that scales `v`.
   * @return {Vector4} A reference to this vector.
   */
  addScaledVector(t, e) {
    return this.x += t.x * e, this.y += t.y * e, this.z += t.z * e, this.w += t.w * e, this;
  }
  /**
   * Subtracts the given vector from this instance.
   *
   * @param {Vector4} v - The vector to subtract.
   * @return {Vector4} A reference to this vector.
   */
  sub(t) {
    return this.x -= t.x, this.y -= t.y, this.z -= t.z, this.w -= t.w, this;
  }
  /**
   * Subtracts the given scalar value from all components of this instance.
   *
   * @param {number} s - The scalar to subtract.
   * @return {Vector4} A reference to this vector.
   */
  subScalar(t) {
    return this.x -= t, this.y -= t, this.z -= t, this.w -= t, this;
  }
  /**
   * Subtracts the given vectors and stores the result in this instance.
   *
   * @param {Vector4} a - The first vector.
   * @param {Vector4} b - The second vector.
   * @return {Vector4} A reference to this vector.
   */
  subVectors(t, e) {
    return this.x = t.x - e.x, this.y = t.y - e.y, this.z = t.z - e.z, this.w = t.w - e.w, this;
  }
  /**
   * Multiplies the given vector with this instance.
   *
   * @param {Vector4} v - The vector to multiply.
   * @return {Vector4} A reference to this vector.
   */
  multiply(t) {
    return this.x *= t.x, this.y *= t.y, this.z *= t.z, this.w *= t.w, this;
  }
  /**
   * Multiplies the given scalar value with all components of this instance.
   *
   * @param {number} scalar - The scalar to multiply.
   * @return {Vector4} A reference to this vector.
   */
  multiplyScalar(t) {
    return this.x *= t, this.y *= t, this.z *= t, this.w *= t, this;
  }
  /**
   * Multiplies this vector with the given 4x4 matrix.
   *
   * @param {Matrix4} m - The 4x4 matrix.
   * @return {Vector4} A reference to this vector.
   */
  applyMatrix4(t) {
    const e = this.x, n = this.y, r = this.z, s = this.w, a = t.elements;
    return this.x = a[0] * e + a[4] * n + a[8] * r + a[12] * s, this.y = a[1] * e + a[5] * n + a[9] * r + a[13] * s, this.z = a[2] * e + a[6] * n + a[10] * r + a[14] * s, this.w = a[3] * e + a[7] * n + a[11] * r + a[15] * s, this;
  }
  /**
   * Divides this instance by the given vector.
   *
   * @param {Vector4} v - The vector to divide.
   * @return {Vector4} A reference to this vector.
   */
  divide(t) {
    return this.x /= t.x, this.y /= t.y, this.z /= t.z, this.w /= t.w, this;
  }
  /**
   * Divides this vector by the given scalar.
   *
   * @param {number} scalar - The scalar to divide.
   * @return {Vector4} A reference to this vector.
   */
  divideScalar(t) {
    return this.multiplyScalar(1 / t);
  }
  /**
   * Sets the x, y and z components of this
   * vector to the quaternion's axis and w to the angle.
   *
   * @param {Quaternion} q - The Quaternion to set.
   * @return {Vector4} A reference to this vector.
   */
  setAxisAngleFromQuaternion(t) {
    this.w = 2 * Math.acos(t.w);
    const e = Math.sqrt(1 - t.w * t.w);
    return e < 1e-4 ? (this.x = 1, this.y = 0, this.z = 0) : (this.x = t.x / e, this.y = t.y / e, this.z = t.z / e), this;
  }
  /**
   * Sets the x, y and z components of this
   * vector to the axis of rotation and w to the angle.
   *
   * @param {Matrix4} m - A 4x4 matrix of which the upper left 3x3 matrix is a pure rotation matrix.
   * @return {Vector4} A reference to this vector.
   */
  setAxisAngleFromRotationMatrix(t) {
    let e, n, r, s;
    const c = t.elements, l = c[0], u = c[4], f = c[8], d = c[1], p = c[5], _ = c[9], y = c[2], g = c[6], m = c[10];
    if (Math.abs(u - d) < 0.01 && Math.abs(f - y) < 0.01 && Math.abs(_ - g) < 0.01) {
      if (Math.abs(u + d) < 0.1 && Math.abs(f + y) < 0.1 && Math.abs(_ + g) < 0.1 && Math.abs(l + p + m - 3) < 0.1)
        return this.set(1, 0, 0, 0), this;
      e = Math.PI;
      const T = (l + 1) / 2, E = (p + 1) / 2, h = (m + 1) / 2, v = (u + d) / 4, x = (f + y) / 4, A = (_ + g) / 4;
      return T > E && T > h ? T < 0.01 ? (n = 0, r = 0.707106781, s = 0.707106781) : (n = Math.sqrt(T), r = v / n, s = x / n) : E > h ? E < 0.01 ? (n = 0.707106781, r = 0, s = 0.707106781) : (r = Math.sqrt(E), n = v / r, s = A / r) : h < 0.01 ? (n = 0.707106781, r = 0.707106781, s = 0) : (s = Math.sqrt(h), n = x / s, r = A / s), this.set(n, r, s, e), this;
    }
    let b = Math.sqrt((g - _) * (g - _) + (f - y) * (f - y) + (d - u) * (d - u));
    return Math.abs(b) < 1e-3 && (b = 1), this.x = (g - _) / b, this.y = (f - y) / b, this.z = (d - u) / b, this.w = Math.acos((l + p + m - 1) / 2), this;
  }
  /**
   * Sets the vector components to the position elements of the
   * given transformation matrix.
   *
   * @param {Matrix4} m - The 4x4 matrix.
   * @return {Vector4} A reference to this vector.
   */
  setFromMatrixPosition(t) {
    const e = t.elements;
    return this.x = e[12], this.y = e[13], this.z = e[14], this.w = e[15], this;
  }
  /**
   * If this vector's x, y, z or w value is greater than the given vector's x, y, z or w
   * value, replace that value with the corresponding min value.
   *
   * @param {Vector4} v - The vector.
   * @return {Vector4} A reference to this vector.
   */
  min(t) {
    return this.x = Math.min(this.x, t.x), this.y = Math.min(this.y, t.y), this.z = Math.min(this.z, t.z), this.w = Math.min(this.w, t.w), this;
  }
  /**
   * If this vector's x, y, z or w value is less than the given vector's x, y, z or w
   * value, replace that value with the corresponding max value.
   *
   * @param {Vector4} v - The vector.
   * @return {Vector4} A reference to this vector.
   */
  max(t) {
    return this.x = Math.max(this.x, t.x), this.y = Math.max(this.y, t.y), this.z = Math.max(this.z, t.z), this.w = Math.max(this.w, t.w), this;
  }
  /**
   * If this vector's x, y, z or w value is greater than the max vector's x, y, z or w
   * value, it is replaced by the corresponding value.
   * If this vector's x, y, z or w value is less than the min vector's x, y, z or w value,
   * it is replaced by the corresponding value.
   *
   * @param {Vector4} min - The minimum x, y and z values.
   * @param {Vector4} max - The maximum x, y and z values in the desired range.
   * @return {Vector4} A reference to this vector.
   */
  clamp(t, e) {
    return this.x = Qt(this.x, t.x, e.x), this.y = Qt(this.y, t.y, e.y), this.z = Qt(this.z, t.z, e.z), this.w = Qt(this.w, t.w, e.w), this;
  }
  /**
   * If this vector's x, y, z or w values are greater than the max value, they are
   * replaced by the max value.
   * If this vector's x, y, z or w values are less than the min value, they are
   * replaced by the min value.
   *
   * @param {number} minVal - The minimum value the components will be clamped to.
   * @param {number} maxVal - The maximum value the components will be clamped to.
   * @return {Vector4} A reference to this vector.
   */
  clampScalar(t, e) {
    return this.x = Qt(this.x, t, e), this.y = Qt(this.y, t, e), this.z = Qt(this.z, t, e), this.w = Qt(this.w, t, e), this;
  }
  /**
   * If this vector's length is greater than the max value, it is replaced by
   * the max value.
   * If this vector's length is less than the min value, it is replaced by the
   * min value.
   *
   * @param {number} min - The minimum value the vector length will be clamped to.
   * @param {number} max - The maximum value the vector length will be clamped to.
   * @return {Vector4} A reference to this vector.
   */
  clampLength(t, e) {
    const n = this.length();
    return this.divideScalar(n || 1).multiplyScalar(Qt(n, t, e));
  }
  /**
   * The components of this vector are rounded down to the nearest integer value.
   *
   * @return {Vector4} A reference to this vector.
   */
  floor() {
    return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this.z = Math.floor(this.z), this.w = Math.floor(this.w), this;
  }
  /**
   * The components of this vector are rounded up to the nearest integer value.
   *
   * @return {Vector4} A reference to this vector.
   */
  ceil() {
    return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this.z = Math.ceil(this.z), this.w = Math.ceil(this.w), this;
  }
  /**
   * The components of this vector are rounded to the nearest integer value
   *
   * @return {Vector4} A reference to this vector.
   */
  round() {
    return this.x = Math.round(this.x), this.y = Math.round(this.y), this.z = Math.round(this.z), this.w = Math.round(this.w), this;
  }
  /**
   * The components of this vector are rounded towards zero (up if negative,
   * down if positive) to an integer value.
   *
   * @return {Vector4} A reference to this vector.
   */
  roundToZero() {
    return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this.z = Math.trunc(this.z), this.w = Math.trunc(this.w), this;
  }
  /**
   * Inverts this vector - i.e. sets x = -x, y = -y, z = -z, w = -w.
   *
   * @return {Vector4} A reference to this vector.
   */
  negate() {
    return this.x = -this.x, this.y = -this.y, this.z = -this.z, this.w = -this.w, this;
  }
  /**
   * Calculates the dot product of the given vector with this instance.
   *
   * @param {Vector4} v - The vector to compute the dot product with.
   * @return {number} The result of the dot product.
   */
  dot(t) {
    return this.x * t.x + this.y * t.y + this.z * t.z + this.w * t.w;
  }
  /**
   * Computes the square of the Euclidean length (straight-line length) from
   * (0, 0, 0, 0) to (x, y, z, w). If you are comparing the lengths of vectors, you should
   * compare the length squared instead as it is slightly more efficient to calculate.
   *
   * @return {number} The square length of this vector.
   */
  lengthSq() {
    return this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w;
  }
  /**
   * Computes the  Euclidean length (straight-line length) from (0, 0, 0, 0) to (x, y, z, w).
   *
   * @return {number} The length of this vector.
   */
  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w);
  }
  /**
   * Computes the Manhattan length of this vector.
   *
   * @return {number} The length of this vector.
   */
  manhattanLength() {
    return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z) + Math.abs(this.w);
  }
  /**
   * Converts this vector to a unit vector - that is, sets it equal to a vector
   * with the same direction as this one, but with a vector length of `1`.
   *
   * @return {Vector4} A reference to this vector.
   */
  normalize() {
    return this.divideScalar(this.length() || 1);
  }
  /**
   * Sets this vector to a vector with the same direction as this one, but
   * with the specified length.
   *
   * @param {number} length - The new length of this vector.
   * @return {Vector4} A reference to this vector.
   */
  setLength(t) {
    return this.normalize().multiplyScalar(t);
  }
  /**
   * Linearly interpolates between the given vector and this instance, where
   * alpha is the percent distance along the line - alpha = 0 will be this
   * vector, and alpha = 1 will be the given one.
   *
   * @param {Vector4} v - The vector to interpolate towards.
   * @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
   * @return {Vector4} A reference to this vector.
   */
  lerp(t, e) {
    return this.x += (t.x - this.x) * e, this.y += (t.y - this.y) * e, this.z += (t.z - this.z) * e, this.w += (t.w - this.w) * e, this;
  }
  /**
   * Linearly interpolates between the given vectors, where alpha is the percent
   * distance along the line - alpha = 0 will be first vector, and alpha = 1 will
   * be the second one. The result is stored in this instance.
   *
   * @param {Vector4} v1 - The first vector.
   * @param {Vector4} v2 - The second vector.
   * @param {number} alpha - The interpolation factor, typically in the closed interval `[0, 1]`.
   * @return {Vector4} A reference to this vector.
   */
  lerpVectors(t, e, n) {
    return this.x = t.x + (e.x - t.x) * n, this.y = t.y + (e.y - t.y) * n, this.z = t.z + (e.z - t.z) * n, this.w = t.w + (e.w - t.w) * n, this;
  }
  /**
   * Returns `true` if this vector is equal with the given one.
   *
   * @param {Vector4} v - The vector to test for equality.
   * @return {boolean} Whether this vector is equal with the given one.
   */
  equals(t) {
    return t.x === this.x && t.y === this.y && t.z === this.z && t.w === this.w;
  }
  /**
   * Sets this vector's x value to be `array[ offset ]`, y value to be `array[ offset + 1 ]`,
   * z value to be `array[ offset + 2 ]`, w value to be `array[ offset + 3 ]`.
   *
   * @param {Array<number>} array - An array holding the vector component values.
   * @param {number} [offset=0] - The offset into the array.
   * @return {Vector4} A reference to this vector.
   */
  fromArray(t, e = 0) {
    return this.x = t[e], this.y = t[e + 1], this.z = t[e + 2], this.w = t[e + 3], this;
  }
  /**
   * Writes the components of this vector to the given array. If no array is provided,
   * the method returns a new instance.
   *
   * @param {Array<number>} [array=[]] - The target array holding the vector components.
   * @param {number} [offset=0] - Index of the first element in the array.
   * @return {Array<number>} The vector components.
   */
  toArray(t = [], e = 0) {
    return t[e] = this.x, t[e + 1] = this.y, t[e + 2] = this.z, t[e + 3] = this.w, t;
  }
  /**
   * Sets the components of this vector from the given buffer attribute.
   *
   * @param {BufferAttribute} attribute - The buffer attribute holding vector data.
   * @param {number} index - The index into the attribute.
   * @return {Vector4} A reference to this vector.
   */
  fromBufferAttribute(t, e) {
    return this.x = t.getX(e), this.y = t.getY(e), this.z = t.getZ(e), this.w = t.getW(e), this;
  }
  /**
   * Sets each component of this vector to a pseudo-random value between `0` and
   * `1`, excluding `1`.
   *
   * @return {Vector4} A reference to this vector.
   */
  random() {
    return this.x = Math.random(), this.y = Math.random(), this.z = Math.random(), this.w = Math.random(), this;
  }
  *[Symbol.iterator]() {
    yield this.x, yield this.y, yield this.z, yield this.w;
  }
}
class ch extends xr {
  /**
   * Render target options.
   *
   * @typedef {Object} RenderTarget~Options
   * @property {boolean} [generateMipmaps=false] - Whether to generate mipmaps or not.
   * @property {number} [magFilter=LinearFilter] - The mag filter.
   * @property {number} [minFilter=LinearFilter] - The min filter.
   * @property {number} [format=RGBAFormat] - The texture format.
   * @property {number} [type=UnsignedByteType] - The texture type.
   * @property {?string} [internalFormat=null] - The texture's internal format.
   * @property {number} [wrapS=ClampToEdgeWrapping] - The texture's uv wrapping mode.
   * @property {number} [wrapT=ClampToEdgeWrapping] - The texture's uv wrapping mode.
   * @property {number} [anisotropy=1] - The texture's anisotropy value.
   * @property {string} [colorSpace=NoColorSpace] - The texture's color space.
   * @property {boolean} [depthBuffer=true] - Whether to allocate a depth buffer or not.
   * @property {boolean} [stencilBuffer=false] - Whether to allocate a stencil buffer or not.
   * @property {boolean} [resolveDepthBuffer=true] - Whether to resolve the depth buffer or not.
   * @property {boolean} [resolveStencilBuffer=true] - Whether  to resolve the stencil buffer or not.
   * @property {?Texture} [depthTexture=null] - Reference to a depth texture.
   * @property {number} [samples=0] - The MSAA samples count.
   * @property {number} [count=1] - Defines the number of color attachments . Must be at least `1`.
   * @property {number} [depth=1] - The texture depth.
   * @property {boolean} [multiview=false] - Whether this target is used for multiview rendering.
   */
  /**
   * Constructs a new render target.
   *
   * @param {number} [width=1] - The width of the render target.
   * @param {number} [height=1] - The height of the render target.
   * @param {RenderTarget~Options} [options] - The configuration object.
   */
  constructor(t = 1, e = 1, n = {}) {
    super(), n = Object.assign({
      generateMipmaps: !1,
      internalFormat: null,
      minFilter: En,
      depthBuffer: !0,
      stencilBuffer: !1,
      resolveDepthBuffer: !0,
      resolveStencilBuffer: !0,
      depthTexture: null,
      samples: 0,
      count: 1,
      depth: 1,
      multiview: !1
    }, n), this.isRenderTarget = !0, this.width = t, this.height = e, this.depth = n.depth, this.scissor = new xe(0, 0, t, e), this.scissorTest = !1, this.viewport = new xe(0, 0, t, e);
    const r = { width: t, height: e, depth: n.depth }, s = new Ue(r);
    this.textures = [];
    const a = n.count;
    for (let o = 0; o < a; o++)
      this.textures[o] = s.clone(), this.textures[o].isRenderTargetTexture = !0, this.textures[o].renderTarget = this;
    this._setTextureOptions(n), this.depthBuffer = n.depthBuffer, this.stencilBuffer = n.stencilBuffer, this.resolveDepthBuffer = n.resolveDepthBuffer, this.resolveStencilBuffer = n.resolveStencilBuffer, this._depthTexture = null, this.depthTexture = n.depthTexture, this.samples = n.samples, this.multiview = n.multiview;
  }
  _setTextureOptions(t = {}) {
    const e = {
      minFilter: En,
      generateMipmaps: !1,
      flipY: !1,
      internalFormat: null
    };
    t.mapping !== void 0 && (e.mapping = t.mapping), t.wrapS !== void 0 && (e.wrapS = t.wrapS), t.wrapT !== void 0 && (e.wrapT = t.wrapT), t.wrapR !== void 0 && (e.wrapR = t.wrapR), t.magFilter !== void 0 && (e.magFilter = t.magFilter), t.minFilter !== void 0 && (e.minFilter = t.minFilter), t.format !== void 0 && (e.format = t.format), t.type !== void 0 && (e.type = t.type), t.anisotropy !== void 0 && (e.anisotropy = t.anisotropy), t.colorSpace !== void 0 && (e.colorSpace = t.colorSpace), t.flipY !== void 0 && (e.flipY = t.flipY), t.generateMipmaps !== void 0 && (e.generateMipmaps = t.generateMipmaps), t.internalFormat !== void 0 && (e.internalFormat = t.internalFormat);
    for (let n = 0; n < this.textures.length; n++)
      this.textures[n].setValues(e);
  }
  /**
   * The texture representing the default color attachment.
   *
   * @type {Texture}
   */
  get texture() {
    return this.textures[0];
  }
  set texture(t) {
    this.textures[0] = t;
  }
  set depthTexture(t) {
    this._depthTexture !== null && (this._depthTexture.renderTarget = null), t !== null && (t.renderTarget = this), this._depthTexture = t;
  }
  /**
   * Instead of saving the depth in a renderbuffer, a texture
   * can be used instead which is useful for further processing
   * e.g. in context of post-processing.
   *
   * @type {?DepthTexture}
   * @default null
   */
  get depthTexture() {
    return this._depthTexture;
  }
  /**
   * Sets the size of this render target.
   *
   * @param {number} width - The width.
   * @param {number} height - The height.
   * @param {number} [depth=1] - The depth.
   */
  setSize(t, e, n = 1) {
    if (this.width !== t || this.height !== e || this.depth !== n) {
      this.width = t, this.height = e, this.depth = n;
      for (let r = 0, s = this.textures.length; r < s; r++)
        this.textures[r].image.width = t, this.textures[r].image.height = e, this.textures[r].image.depth = n, this.textures[r].isArrayTexture = this.textures[r].image.depth > 1;
      this.dispose();
    }
    this.viewport.set(0, 0, t, e), this.scissor.set(0, 0, t, e);
  }
  /**
   * Returns a new render target with copied values from this instance.
   *
   * @return {RenderTarget} A clone of this instance.
   */
  clone() {
    return new this.constructor().copy(this);
  }
  /**
   * Copies the settings of the given render target. This is a structural copy so
   * no resources are shared between render targets after the copy. That includes
   * all MRT textures and the depth texture.
   *
   * @param {RenderTarget} source - The render target to copy.
   * @return {RenderTarget} A reference to this instance.
   */
  copy(t) {
    this.width = t.width, this.height = t.height, this.depth = t.depth, this.scissor.copy(t.scissor), this.scissorTest = t.scissorTest, this.viewport.copy(t.viewport), this.textures.length = 0;
    for (let e = 0, n = t.textures.length; e < n; e++) {
      this.textures[e] = t.textures[e].clone(), this.textures[e].isRenderTargetTexture = !0, this.textures[e].renderTarget = this;
      const r = Object.assign({}, t.textures[e].image);
      this.textures[e].source = new Ho(r);
    }
    return this.depthBuffer = t.depthBuffer, this.stencilBuffer = t.stencilBuffer, this.resolveDepthBuffer = t.resolveDepthBuffer, this.resolveStencilBuffer = t.resolveStencilBuffer, t.depthTexture !== null && (this.depthTexture = t.depthTexture.clone()), this.samples = t.samples, this;
  }
  /**
   * Frees the GPU-related resources allocated by this instance. Call this
   * method whenever this instance is no longer used in your app.
   *
   * @fires RenderTarget#dispose
   */
  dispose() {
    this.dispatchEvent({ type: "dispose" });
  }
}
class Di extends ch {
  /**
   * Constructs a new 3D render target.
   *
   * @param {number} [width=1] - The width of the render target.
   * @param {number} [height=1] - The height of the render target.
   * @param {RenderTarget~Options} [options] - The configuration object.
   */
  constructor(t = 1, e = 1, n = {}) {
    super(t, e, n), this.isWebGLRenderTarget = !0;
  }
}
class Ml extends Ue {
  /**
   * Constructs a new data array texture.
   *
   * @param {?TypedArray} [data=null] - The buffer data.
   * @param {number} [width=1] - The width of the texture.
   * @param {number} [height=1] - The height of the texture.
   * @param {number} [depth=1] - The depth of the texture.
   */
  constructor(t = null, e = 1, n = 1, r = 1) {
    super(null), this.isDataArrayTexture = !0, this.image = { data: t, width: e, height: n, depth: r }, this.magFilter = Ze, this.minFilter = Ze, this.wrapR = Ri, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1, this.layerUpdates = /* @__PURE__ */ new Set();
  }
  /**
   * Describes that a specific layer of the texture needs to be updated.
   * Normally when {@link Texture#needsUpdate} is set to `true`, the
   * entire data texture array is sent to the GPU. Marking specific
   * layers will only transmit subsets of all mipmaps associated with a
   * specific depth in the array which is often much more performant.
   *
   * @param {number} layerIndex - The layer index that should be updated.
   */
  addLayerUpdate(t) {
    this.layerUpdates.add(t);
  }
  /**
   * Resets the layer updates registry.
   */
  clearLayerUpdates() {
    this.layerUpdates.clear();
  }
}
class lh extends Ue {
  /**
   * Constructs a new data array texture.
   *
   * @param {?TypedArray} [data=null] - The buffer data.
   * @param {number} [width=1] - The width of the texture.
   * @param {number} [height=1] - The height of the texture.
   * @param {number} [depth=1] - The depth of the texture.
   */
  constructor(t = null, e = 1, n = 1, r = 1) {
    super(null), this.isData3DTexture = !0, this.image = { data: t, width: e, height: n, depth: r }, this.magFilter = Ze, this.minFilter = Ze, this.wrapR = Ri, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1;
  }
}
class Fi {
  /**
   * Constructs a new bounding box.
   *
   * @param {Vector3} [min=(Infinity,Infinity,Infinity)] - A vector representing the lower boundary of the box.
   * @param {Vector3} [max=(-Infinity,-Infinity,-Infinity)] - A vector representing the upper boundary of the box.
   */
  constructor(t = new W(1 / 0, 1 / 0, 1 / 0), e = new W(-1 / 0, -1 / 0, -1 / 0)) {
    this.isBox3 = !0, this.min = t, this.max = e;
  }
  /**
   * Sets the lower and upper boundaries of this box.
   * Please note that this method only copies the values from the given objects.
   *
   * @param {Vector3} min - The lower boundary of the box.
   * @param {Vector3} max - The upper boundary of the box.
   * @return {Box3} A reference to this bounding box.
   */
  set(t, e) {
    return this.min.copy(t), this.max.copy(e), this;
  }
  /**
   * Sets the upper and lower bounds of this box so it encloses the position data
   * in the given array.
   *
   * @param {Array<number>} array - An array holding 3D position data.
   * @return {Box3} A reference to this bounding box.
   */
  setFromArray(t) {
    this.makeEmpty();
    for (let e = 0, n = t.length; e < n; e += 3)
      this.expandByPoint(cn.fromArray(t, e));
    return this;
  }
  /**
   * Sets the upper and lower bounds of this box so it encloses the position data
   * in the given buffer attribute.
   *
   * @param {BufferAttribute} attribute - A buffer attribute holding 3D position data.
   * @return {Box3} A reference to this bounding box.
   */
  setFromBufferAttribute(t) {
    this.makeEmpty();
    for (let e = 0, n = t.count; e < n; e++)
      this.expandByPoint(cn.fromBufferAttribute(t, e));
    return this;
  }
  /**
   * Sets the upper and lower bounds of this box so it encloses the position data
   * in the given array.
   *
   * @param {Array<Vector3>} points - An array holding 3D position data as instances of {@link Vector3}.
   * @return {Box3} A reference to this bounding box.
   */
  setFromPoints(t) {
    this.makeEmpty();
    for (let e = 0, n = t.length; e < n; e++)
      this.expandByPoint(t[e]);
    return this;
  }
  /**
   * Centers this box on the given center vector and sets this box's width, height and
   * depth to the given size values.
   *
   * @param {Vector3} center - The center of the box.
   * @param {Vector3} size - The x, y and z dimensions of the box.
   * @return {Box3} A reference to this bounding box.
   */
  setFromCenterAndSize(t, e) {
    const n = cn.copy(e).multiplyScalar(0.5);
    return this.min.copy(t).sub(n), this.max.copy(t).add(n), this;
  }
  /**
   * Computes the world-axis-aligned bounding box for the given 3D object
   * (including its children), accounting for the object's, and children's,
   * world transforms. The function may result in a larger box than strictly necessary.
   *
   * @param {Object3D} object - The 3D object to compute the bounding box for.
   * @param {boolean} [precise=false] - If set to `true`, the method computes the smallest
   * world-axis-aligned bounding box at the expense of more computation.
   * @return {Box3} A reference to this bounding box.
   */
  setFromObject(t, e = !1) {
    return this.makeEmpty(), this.expandByObject(t, e);
  }
  /**
   * Returns a new box with copied values from this instance.
   *
   * @return {Box3} A clone of this instance.
   */
  clone() {
    return new this.constructor().copy(this);
  }
  /**
   * Copies the values of the given box to this instance.
   *
   * @param {Box3} box - The box to copy.
   * @return {Box3} A reference to this bounding box.
   */
  copy(t) {
    return this.min.copy(t.min), this.max.copy(t.max), this;
  }
  /**
   * Makes this box empty which means in encloses a zero space in 3D.
   *
   * @return {Box3} A reference to this bounding box.
   */
  makeEmpty() {
    return this.min.x = this.min.y = this.min.z = 1 / 0, this.max.x = this.max.y = this.max.z = -1 / 0, this;
  }
  /**
   * Returns true if this box includes zero points within its bounds.
   * Note that a box with equal lower and upper bounds still includes one
   * point, the one both bounds share.
   *
   * @return {boolean} Whether this box is empty or not.
   */
  isEmpty() {
    return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z;
  }
  /**
   * Returns the center point of this box.
   *
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} The center point.
   */
  getCenter(t) {
    return this.isEmpty() ? t.set(0, 0, 0) : t.addVectors(this.min, this.max).multiplyScalar(0.5);
  }
  /**
   * Returns the dimensions of this box.
   *
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} The size.
   */
  getSize(t) {
    return this.isEmpty() ? t.set(0, 0, 0) : t.subVectors(this.max, this.min);
  }
  /**
   * Expands the boundaries of this box to include the given point.
   *
   * @param {Vector3} point - The point that should be included by the bounding box.
   * @return {Box3} A reference to this bounding box.
   */
  expandByPoint(t) {
    return this.min.min(t), this.max.max(t), this;
  }
  /**
   * Expands this box equilaterally by the given vector. The width of this
   * box will be expanded by the x component of the vector in both
   * directions. The height of this box will be expanded by the y component of
   * the vector in both directions. The depth of this box will be
   * expanded by the z component of the vector in both directions.
   *
   * @param {Vector3} vector - The vector that should expand the bounding box.
   * @return {Box3} A reference to this bounding box.
   */
  expandByVector(t) {
    return this.min.sub(t), this.max.add(t), this;
  }
  /**
   * Expands each dimension of the box by the given scalar. If negative, the
   * dimensions of the box will be contracted.
   *
   * @param {number} scalar - The scalar value that should expand the bounding box.
   * @return {Box3} A reference to this bounding box.
   */
  expandByScalar(t) {
    return this.min.addScalar(-t), this.max.addScalar(t), this;
  }
  /**
   * Expands the boundaries of this box to include the given 3D object and
   * its children, accounting for the object's, and children's, world
   * transforms. The function may result in a larger box than strictly
   * necessary (unless the precise parameter is set to true).
   *
   * @param {Object3D} object - The 3D object that should expand the bounding box.
   * @param {boolean} precise - If set to `true`, the method expands the bounding box
   * as little as necessary at the expense of more computation.
   * @return {Box3} A reference to this bounding box.
   */
  expandByObject(t, e = !1) {
    t.updateWorldMatrix(!1, !1);
    const n = t.geometry;
    if (n !== void 0) {
      const s = n.getAttribute("position");
      if (e === !0 && s !== void 0 && t.isInstancedMesh !== !0)
        for (let a = 0, o = s.count; a < o; a++)
          t.isMesh === !0 ? t.getVertexPosition(a, cn) : cn.fromBufferAttribute(s, a), cn.applyMatrix4(t.matrixWorld), this.expandByPoint(cn);
      else
        t.boundingBox !== void 0 ? (t.boundingBox === null && t.computeBoundingBox(), os.copy(t.boundingBox)) : (n.boundingBox === null && n.computeBoundingBox(), os.copy(n.boundingBox)), os.applyMatrix4(t.matrixWorld), this.union(os);
    }
    const r = t.children;
    for (let s = 0, a = r.length; s < a; s++)
      this.expandByObject(r[s], e);
    return this;
  }
  /**
   * Returns `true` if the given point lies within or on the boundaries of this box.
   *
   * @param {Vector3} point - The point to test.
   * @return {boolean} Whether the bounding box contains the given point or not.
   */
  containsPoint(t) {
    return t.x >= this.min.x && t.x <= this.max.x && t.y >= this.min.y && t.y <= this.max.y && t.z >= this.min.z && t.z <= this.max.z;
  }
  /**
   * Returns `true` if this bounding box includes the entirety of the given bounding box.
   * If this box and the given one are identical, this function also returns `true`.
   *
   * @param {Box3} box - The bounding box to test.
   * @return {boolean} Whether the bounding box contains the given bounding box or not.
   */
  containsBox(t) {
    return this.min.x <= t.min.x && t.max.x <= this.max.x && this.min.y <= t.min.y && t.max.y <= this.max.y && this.min.z <= t.min.z && t.max.z <= this.max.z;
  }
  /**
   * Returns a point as a proportion of this box's width, height and depth.
   *
   * @param {Vector3} point - A point in 3D space.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} A point as a proportion of this box's width, height and depth.
   */
  getParameter(t, e) {
    return e.set(
      (t.x - this.min.x) / (this.max.x - this.min.x),
      (t.y - this.min.y) / (this.max.y - this.min.y),
      (t.z - this.min.z) / (this.max.z - this.min.z)
    );
  }
  /**
   * Returns `true` if the given bounding box intersects with this bounding box.
   *
   * @param {Box3} box - The bounding box to test.
   * @return {boolean} Whether the given bounding box intersects with this bounding box.
   */
  intersectsBox(t) {
    return t.max.x >= this.min.x && t.min.x <= this.max.x && t.max.y >= this.min.y && t.min.y <= this.max.y && t.max.z >= this.min.z && t.min.z <= this.max.z;
  }
  /**
   * Returns `true` if the given bounding sphere intersects with this bounding box.
   *
   * @param {Sphere} sphere - The bounding sphere to test.
   * @return {boolean} Whether the given bounding sphere intersects with this bounding box.
   */
  intersectsSphere(t) {
    return this.clampPoint(t.center, cn), cn.distanceToSquared(t.center) <= t.radius * t.radius;
  }
  /**
   * Returns `true` if the given plane intersects with this bounding box.
   *
   * @param {Plane} plane - The plane to test.
   * @return {boolean} Whether the given plane intersects with this bounding box.
   */
  intersectsPlane(t) {
    let e, n;
    return t.normal.x > 0 ? (e = t.normal.x * this.min.x, n = t.normal.x * this.max.x) : (e = t.normal.x * this.max.x, n = t.normal.x * this.min.x), t.normal.y > 0 ? (e += t.normal.y * this.min.y, n += t.normal.y * this.max.y) : (e += t.normal.y * this.max.y, n += t.normal.y * this.min.y), t.normal.z > 0 ? (e += t.normal.z * this.min.z, n += t.normal.z * this.max.z) : (e += t.normal.z * this.max.z, n += t.normal.z * this.min.z), e <= -t.constant && n >= -t.constant;
  }
  /**
   * Returns `true` if the given triangle intersects with this bounding box.
   *
   * @param {Triangle} triangle - The triangle to test.
   * @return {boolean} Whether the given triangle intersects with this bounding box.
   */
  intersectsTriangle(t) {
    if (this.isEmpty())
      return !1;
    this.getCenter(Ar), cs.subVectors(this.max, Ar), Vi.subVectors(t.a, Ar), Wi.subVectors(t.b, Ar), Xi.subVectors(t.c, Ar), Yn.subVectors(Wi, Vi), $n.subVectors(Xi, Wi), gi.subVectors(Vi, Xi);
    let e = [
      0,
      -Yn.z,
      Yn.y,
      0,
      -$n.z,
      $n.y,
      0,
      -gi.z,
      gi.y,
      Yn.z,
      0,
      -Yn.x,
      $n.z,
      0,
      -$n.x,
      gi.z,
      0,
      -gi.x,
      -Yn.y,
      Yn.x,
      0,
      -$n.y,
      $n.x,
      0,
      -gi.y,
      gi.x,
      0
    ];
    return !oa(e, Vi, Wi, Xi, cs) || (e = [1, 0, 0, 0, 1, 0, 0, 0, 1], !oa(e, Vi, Wi, Xi, cs)) ? !1 : (ls.crossVectors(Yn, $n), e = [ls.x, ls.y, ls.z], oa(e, Vi, Wi, Xi, cs));
  }
  /**
   * Clamps the given point within the bounds of this box.
   *
   * @param {Vector3} point - The point to clamp.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} The clamped point.
   */
  clampPoint(t, e) {
    return e.copy(t).clamp(this.min, this.max);
  }
  /**
   * Returns the euclidean distance from any edge of this box to the specified point. If
   * the given point lies inside of this box, the distance will be `0`.
   *
   * @param {Vector3} point - The point to compute the distance to.
   * @return {number} The euclidean distance.
   */
  distanceToPoint(t) {
    return this.clampPoint(t, cn).distanceTo(t);
  }
  /**
   * Returns a bounding sphere that encloses this bounding box.
   *
   * @param {Sphere} target - The target sphere that is used to store the method's result.
   * @return {Sphere} The bounding sphere that encloses this bounding box.
   */
  getBoundingSphere(t) {
    return this.isEmpty() ? t.makeEmpty() : (this.getCenter(t.center), t.radius = this.getSize(cn).length() * 0.5), t;
  }
  /**
   * Computes the intersection of this bounding box and the given one, setting the upper
   * bound of this box to the lesser of the two boxes' upper bounds and the
   * lower bound of this box to the greater of the two boxes' lower bounds. If
   * there's no overlap, makes this box empty.
   *
   * @param {Box3} box - The bounding box to intersect with.
   * @return {Box3} A reference to this bounding box.
   */
  intersect(t) {
    return this.min.max(t.min), this.max.min(t.max), this.isEmpty() && this.makeEmpty(), this;
  }
  /**
   * Computes the union of this box and another and the given one, setting the upper
   * bound of this box to the greater of the two boxes' upper bounds and the
   * lower bound of this box to the lesser of the two boxes' lower bounds.
   *
   * @param {Box3} box - The bounding box that will be unioned with this instance.
   * @return {Box3} A reference to this bounding box.
   */
  union(t) {
    return this.min.min(t.min), this.max.max(t.max), this;
  }
  /**
   * Transforms this bounding box by the given 4x4 transformation matrix.
   *
   * @param {Matrix4} matrix - The transformation matrix.
   * @return {Box3} A reference to this bounding box.
   */
  applyMatrix4(t) {
    return this.isEmpty() ? this : (Cn[0].set(this.min.x, this.min.y, this.min.z).applyMatrix4(t), Cn[1].set(this.min.x, this.min.y, this.max.z).applyMatrix4(t), Cn[2].set(this.min.x, this.max.y, this.min.z).applyMatrix4(t), Cn[3].set(this.min.x, this.max.y, this.max.z).applyMatrix4(t), Cn[4].set(this.max.x, this.min.y, this.min.z).applyMatrix4(t), Cn[5].set(this.max.x, this.min.y, this.max.z).applyMatrix4(t), Cn[6].set(this.max.x, this.max.y, this.min.z).applyMatrix4(t), Cn[7].set(this.max.x, this.max.y, this.max.z).applyMatrix4(t), this.setFromPoints(Cn), this);
  }
  /**
   * Adds the given offset to both the upper and lower bounds of this bounding box,
   * effectively moving it in 3D space.
   *
   * @param {Vector3} offset - The offset that should be used to translate the bounding box.
   * @return {Box3} A reference to this bounding box.
   */
  translate(t) {
    return this.min.add(t), this.max.add(t), this;
  }
  /**
   * Returns `true` if this bounding box is equal with the given one.
   *
   * @param {Box3} box - The box to test for equality.
   * @return {boolean} Whether this bounding box is equal with the given one.
   */
  equals(t) {
    return t.min.equals(this.min) && t.max.equals(this.max);
  }
  /**
   * Returns a serialized structure of the bounding box.
   *
   * @return {Object} Serialized structure with fields representing the object state.
   */
  toJSON() {
    return {
      min: this.min.toArray(),
      max: this.max.toArray()
    };
  }
  /**
   * Returns a serialized structure of the bounding box.
   *
   * @param {Object} json - The serialized json to set the box from.
   * @return {Box3} A reference to this bounding box.
   */
  fromJSON(t) {
    return this.min.fromArray(t.min), this.max.fromArray(t.max), this;
  }
}
const Cn = [
  /* @__PURE__ */ new W(),
  /* @__PURE__ */ new W(),
  /* @__PURE__ */ new W(),
  /* @__PURE__ */ new W(),
  /* @__PURE__ */ new W(),
  /* @__PURE__ */ new W(),
  /* @__PURE__ */ new W(),
  /* @__PURE__ */ new W()
], cn = /* @__PURE__ */ new W(), os = /* @__PURE__ */ new Fi(), Vi = /* @__PURE__ */ new W(), Wi = /* @__PURE__ */ new W(), Xi = /* @__PURE__ */ new W(), Yn = /* @__PURE__ */ new W(), $n = /* @__PURE__ */ new W(), gi = /* @__PURE__ */ new W(), Ar = /* @__PURE__ */ new W(), cs = /* @__PURE__ */ new W(), ls = /* @__PURE__ */ new W(), _i = /* @__PURE__ */ new W();
function oa(i, t, e, n, r) {
  for (let s = 0, a = i.length - 3; s <= a; s += 3) {
    _i.fromArray(i, s);
    const o = r.x * Math.abs(_i.x) + r.y * Math.abs(_i.y) + r.z * Math.abs(_i.z), c = t.dot(_i), l = e.dot(_i), u = n.dot(_i);
    if (Math.max(-Math.max(c, l, u), Math.min(c, l, u)) > o)
      return !1;
  }
  return !0;
}
const uh = /* @__PURE__ */ new Fi(), wr = /* @__PURE__ */ new W(), ca = /* @__PURE__ */ new W();
class ns {
  /**
   * Constructs a new sphere.
   *
   * @param {Vector3} [center=(0,0,0)] - The center of the sphere
   * @param {number} [radius=-1] - The radius of the sphere.
   */
  constructor(t = new W(), e = -1) {
    this.isSphere = !0, this.center = t, this.radius = e;
  }
  /**
   * Sets the sphere's components by copying the given values.
   *
   * @param {Vector3} center - The center.
   * @param {number} radius - The radius.
   * @return {Sphere} A reference to this sphere.
   */
  set(t, e) {
    return this.center.copy(t), this.radius = e, this;
  }
  /**
   * Computes the minimum bounding sphere for list of points.
   * If the optional center point is given, it is used as the sphere's
   * center. Otherwise, the center of the axis-aligned bounding box
   * encompassing the points is calculated.
   *
   * @param {Array<Vector3>} points - A list of points in 3D space.
   * @param {Vector3} [optionalCenter] - The center of the sphere.
   * @return {Sphere} A reference to this sphere.
   */
  setFromPoints(t, e) {
    const n = this.center;
    e !== void 0 ? n.copy(e) : uh.setFromPoints(t).getCenter(n);
    let r = 0;
    for (let s = 0, a = t.length; s < a; s++)
      r = Math.max(r, n.distanceToSquared(t[s]));
    return this.radius = Math.sqrt(r), this;
  }
  /**
   * Copies the values of the given sphere to this instance.
   *
   * @param {Sphere} sphere - The sphere to copy.
   * @return {Sphere} A reference to this sphere.
   */
  copy(t) {
    return this.center.copy(t.center), this.radius = t.radius, this;
  }
  /**
   * Returns `true` if the sphere is empty (the radius set to a negative number).
   *
   * Spheres with a radius of `0` contain only their center point and are not
   * considered to be empty.
   *
   * @return {boolean} Whether this sphere is empty or not.
   */
  isEmpty() {
    return this.radius < 0;
  }
  /**
   * Makes this sphere empty which means in encloses a zero space in 3D.
   *
   * @return {Sphere} A reference to this sphere.
   */
  makeEmpty() {
    return this.center.set(0, 0, 0), this.radius = -1, this;
  }
  /**
   * Returns `true` if this sphere contains the given point inclusive of
   * the surface of the sphere.
   *
   * @param {Vector3} point - The point to check.
   * @return {boolean} Whether this sphere contains the given point or not.
   */
  containsPoint(t) {
    return t.distanceToSquared(this.center) <= this.radius * this.radius;
  }
  /**
   * Returns the closest distance from the boundary of the sphere to the
   * given point. If the sphere contains the point, the distance will
   * be negative.
   *
   * @param {Vector3} point - The point to compute the distance to.
   * @return {number} The distance to the point.
   */
  distanceToPoint(t) {
    return t.distanceTo(this.center) - this.radius;
  }
  /**
   * Returns `true` if this sphere intersects with the given one.
   *
   * @param {Sphere} sphere - The sphere to test.
   * @return {boolean} Whether this sphere intersects with the given one or not.
   */
  intersectsSphere(t) {
    const e = this.radius + t.radius;
    return t.center.distanceToSquared(this.center) <= e * e;
  }
  /**
   * Returns `true` if this sphere intersects with the given box.
   *
   * @param {Box3} box - The box to test.
   * @return {boolean} Whether this sphere intersects with the given box or not.
   */
  intersectsBox(t) {
    return t.intersectsSphere(this);
  }
  /**
   * Returns `true` if this sphere intersects with the given plane.
   *
   * @param {Plane} plane - The plane to test.
   * @return {boolean} Whether this sphere intersects with the given plane or not.
   */
  intersectsPlane(t) {
    return Math.abs(t.distanceToPoint(this.center)) <= this.radius;
  }
  /**
   * Clamps a point within the sphere. If the point is outside the sphere, it
   * will clamp it to the closest point on the edge of the sphere. Points
   * already inside the sphere will not be affected.
   *
   * @param {Vector3} point - The plane to clamp.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} The clamped point.
   */
  clampPoint(t, e) {
    const n = this.center.distanceToSquared(t);
    return e.copy(t), n > this.radius * this.radius && (e.sub(this.center).normalize(), e.multiplyScalar(this.radius).add(this.center)), e;
  }
  /**
   * Returns a bounding box that encloses this sphere.
   *
   * @param {Box3} target - The target box that is used to store the method's result.
   * @return {Box3} The bounding box that encloses this sphere.
   */
  getBoundingBox(t) {
    return this.isEmpty() ? (t.makeEmpty(), t) : (t.set(this.center, this.center), t.expandByScalar(this.radius), t);
  }
  /**
   * Transforms this sphere with the given 4x4 transformation matrix.
   *
   * @param {Matrix4} matrix - The transformation matrix.
   * @return {Sphere} A reference to this sphere.
   */
  applyMatrix4(t) {
    return this.center.applyMatrix4(t), this.radius = this.radius * t.getMaxScaleOnAxis(), this;
  }
  /**
   * Translates the sphere's center by the given offset.
   *
   * @param {Vector3} offset - The offset.
   * @return {Sphere} A reference to this sphere.
   */
  translate(t) {
    return this.center.add(t), this;
  }
  /**
   * Expands the boundaries of this sphere to include the given point.
   *
   * @param {Vector3} point - The point to include.
   * @return {Sphere} A reference to this sphere.
   */
  expandByPoint(t) {
    if (this.isEmpty())
      return this.center.copy(t), this.radius = 0, this;
    wr.subVectors(t, this.center);
    const e = wr.lengthSq();
    if (e > this.radius * this.radius) {
      const n = Math.sqrt(e), r = (n - this.radius) * 0.5;
      this.center.addScaledVector(wr, r / n), this.radius += r;
    }
    return this;
  }
  /**
   * Expands this sphere to enclose both the original sphere and the given sphere.
   *
   * @param {Sphere} sphere - The sphere to include.
   * @return {Sphere} A reference to this sphere.
   */
  union(t) {
    return t.isEmpty() ? this : this.isEmpty() ? (this.copy(t), this) : (this.center.equals(t.center) === !0 ? this.radius = Math.max(this.radius, t.radius) : (ca.subVectors(t.center, this.center).setLength(t.radius), this.expandByPoint(wr.copy(t.center).add(ca)), this.expandByPoint(wr.copy(t.center).sub(ca))), this);
  }
  /**
   * Returns `true` if this sphere is equal with the given one.
   *
   * @param {Sphere} sphere - The sphere to test for equality.
   * @return {boolean} Whether this bounding sphere is equal with the given one.
   */
  equals(t) {
    return t.center.equals(this.center) && t.radius === this.radius;
  }
  /**
   * Returns a new sphere with copied values from this instance.
   *
   * @return {Sphere} A clone of this instance.
   */
  clone() {
    return new this.constructor().copy(this);
  }
  /**
   * Returns a serialized structure of the bounding sphere.
   *
   * @return {Object} Serialized structure with fields representing the object state.
   */
  toJSON() {
    return {
      radius: this.radius,
      center: this.center.toArray()
    };
  }
  /**
   * Returns a serialized structure of the bounding sphere.
   *
   * @param {Object} json - The serialized json to set the sphere from.
   * @return {Box3} A reference to this bounding sphere.
   */
  fromJSON(t) {
    return this.radius = t.radius, this.center.fromArray(t.center), this;
  }
}
const Pn = /* @__PURE__ */ new W(), la = /* @__PURE__ */ new W(), us = /* @__PURE__ */ new W(), Kn = /* @__PURE__ */ new W(), ua = /* @__PURE__ */ new W(), hs = /* @__PURE__ */ new W(), ha = /* @__PURE__ */ new W();
class hh {
  /**
   * Constructs a new ray.
   *
   * @param {Vector3} [origin=(0,0,0)] - The origin of the ray.
   * @param {Vector3} [direction=(0,0,-1)] - The (normalized) direction of the ray.
   */
  constructor(t = new W(), e = new W(0, 0, -1)) {
    this.origin = t, this.direction = e;
  }
  /**
   * Sets the ray's components by copying the given values.
   *
   * @param {Vector3} origin - The origin.
   * @param {Vector3} direction - The direction.
   * @return {Ray} A reference to this ray.
   */
  set(t, e) {
    return this.origin.copy(t), this.direction.copy(e), this;
  }
  /**
   * Copies the values of the given ray to this instance.
   *
   * @param {Ray} ray - The ray to copy.
   * @return {Ray} A reference to this ray.
   */
  copy(t) {
    return this.origin.copy(t.origin), this.direction.copy(t.direction), this;
  }
  /**
   * Returns a vector that is located at a given distance along this ray.
   *
   * @param {number} t - The distance along the ray to retrieve a position for.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} A position on the ray.
   */
  at(t, e) {
    return e.copy(this.origin).addScaledVector(this.direction, t);
  }
  /**
   * Adjusts the direction of the ray to point at the given vector in world space.
   *
   * @param {Vector3} v - The target position.
   * @return {Ray} A reference to this ray.
   */
  lookAt(t) {
    return this.direction.copy(t).sub(this.origin).normalize(), this;
  }
  /**
   * Shift the origin of this ray along its direction by the given distance.
   *
   * @param {number} t - The distance along the ray to interpolate.
   * @return {Ray} A reference to this ray.
   */
  recast(t) {
    return this.origin.copy(this.at(t, Pn)), this;
  }
  /**
   * Returns the point along this ray that is closest to the given point.
   *
   * @param {Vector3} point - A point in 3D space to get the closet location on the ray for.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} The closest point on this ray.
   */
  closestPointToPoint(t, e) {
    e.subVectors(t, this.origin);
    const n = e.dot(this.direction);
    return n < 0 ? e.copy(this.origin) : e.copy(this.origin).addScaledVector(this.direction, n);
  }
  /**
   * Returns the distance of the closest approach between this ray and the given point.
   *
   * @param {Vector3} point - A point in 3D space to compute the distance to.
   * @return {number} The distance.
   */
  distanceToPoint(t) {
    return Math.sqrt(this.distanceSqToPoint(t));
  }
  /**
   * Returns the squared distance of the closest approach between this ray and the given point.
   *
   * @param {Vector3} point - A point in 3D space to compute the distance to.
   * @return {number} The squared distance.
   */
  distanceSqToPoint(t) {
    const e = Pn.subVectors(t, this.origin).dot(this.direction);
    return e < 0 ? this.origin.distanceToSquared(t) : (Pn.copy(this.origin).addScaledVector(this.direction, e), Pn.distanceToSquared(t));
  }
  /**
   * Returns the squared distance between this ray and the given line segment.
   *
   * @param {Vector3} v0 - The start point of the line segment.
   * @param {Vector3} v1 - The end point of the line segment.
   * @param {Vector3} [optionalPointOnRay] - When provided, it receives the point on this ray that is closest to the segment.
   * @param {Vector3} [optionalPointOnSegment] - When provided, it receives the point on the line segment that is closest to this ray.
   * @return {number} The squared distance.
   */
  distanceSqToSegment(t, e, n, r) {
    la.copy(t).add(e).multiplyScalar(0.5), us.copy(e).sub(t).normalize(), Kn.copy(this.origin).sub(la);
    const s = t.distanceTo(e) * 0.5, a = -this.direction.dot(us), o = Kn.dot(this.direction), c = -Kn.dot(us), l = Kn.lengthSq(), u = Math.abs(1 - a * a);
    let f, d, p, _;
    if (u > 0)
      if (f = a * c - o, d = a * o - c, _ = s * u, f >= 0)
        if (d >= -_)
          if (d <= _) {
            const y = 1 / u;
            f *= y, d *= y, p = f * (f + a * d + 2 * o) + d * (a * f + d + 2 * c) + l;
          } else
            d = s, f = Math.max(0, -(a * d + o)), p = -f * f + d * (d + 2 * c) + l;
        else
          d = -s, f = Math.max(0, -(a * d + o)), p = -f * f + d * (d + 2 * c) + l;
      else
        d <= -_ ? (f = Math.max(0, -(-a * s + o)), d = f > 0 ? -s : Math.min(Math.max(-s, -c), s), p = -f * f + d * (d + 2 * c) + l) : d <= _ ? (f = 0, d = Math.min(Math.max(-s, -c), s), p = d * (d + 2 * c) + l) : (f = Math.max(0, -(a * s + o)), d = f > 0 ? s : Math.min(Math.max(-s, -c), s), p = -f * f + d * (d + 2 * c) + l);
    else
      d = a > 0 ? -s : s, f = Math.max(0, -(a * d + o)), p = -f * f + d * (d + 2 * c) + l;
    return n && n.copy(this.origin).addScaledVector(this.direction, f), r && r.copy(la).addScaledVector(us, d), p;
  }
  /**
   * Intersects this ray with the given sphere, returning the intersection
   * point or `null` if there is no intersection.
   *
   * @param {Sphere} sphere - The sphere to intersect.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {?Vector3} The intersection point.
   */
  intersectSphere(t, e) {
    Pn.subVectors(t.center, this.origin);
    const n = Pn.dot(this.direction), r = Pn.dot(Pn) - n * n, s = t.radius * t.radius;
    if (r > s) return null;
    const a = Math.sqrt(s - r), o = n - a, c = n + a;
    return c < 0 ? null : o < 0 ? this.at(c, e) : this.at(o, e);
  }
  /**
   * Returns `true` if this ray intersects with the given sphere.
   *
   * @param {Sphere} sphere - The sphere to intersect.
   * @return {boolean} Whether this ray intersects with the given sphere or not.
   */
  intersectsSphere(t) {
    return t.radius < 0 ? !1 : this.distanceSqToPoint(t.center) <= t.radius * t.radius;
  }
  /**
   * Computes the distance from the ray's origin to the given plane. Returns `null` if the ray
   * does not intersect with the plane.
   *
   * @param {Plane} plane - The plane to compute the distance to.
   * @return {?number} Whether this ray intersects with the given sphere or not.
   */
  distanceToPlane(t) {
    const e = t.normal.dot(this.direction);
    if (e === 0)
      return t.distanceToPoint(this.origin) === 0 ? 0 : null;
    const n = -(this.origin.dot(t.normal) + t.constant) / e;
    return n >= 0 ? n : null;
  }
  /**
   * Intersects this ray with the given plane, returning the intersection
   * point or `null` if there is no intersection.
   *
   * @param {Plane} plane - The plane to intersect.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {?Vector3} The intersection point.
   */
  intersectPlane(t, e) {
    const n = this.distanceToPlane(t);
    return n === null ? null : this.at(n, e);
  }
  /**
   * Returns `true` if this ray intersects with the given plane.
   *
   * @param {Plane} plane - The plane to intersect.
   * @return {boolean} Whether this ray intersects with the given plane or not.
   */
  intersectsPlane(t) {
    const e = t.distanceToPoint(this.origin);
    return e === 0 || t.normal.dot(this.direction) * e < 0;
  }
  /**
   * Intersects this ray with the given bounding box, returning the intersection
   * point or `null` if there is no intersection.
   *
   * @param {Box3} box - The box to intersect.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {?Vector3} The intersection point.
   */
  intersectBox(t, e) {
    let n, r, s, a, o, c;
    const l = 1 / this.direction.x, u = 1 / this.direction.y, f = 1 / this.direction.z, d = this.origin;
    return l >= 0 ? (n = (t.min.x - d.x) * l, r = (t.max.x - d.x) * l) : (n = (t.max.x - d.x) * l, r = (t.min.x - d.x) * l), u >= 0 ? (s = (t.min.y - d.y) * u, a = (t.max.y - d.y) * u) : (s = (t.max.y - d.y) * u, a = (t.min.y - d.y) * u), n > a || s > r || ((s > n || isNaN(n)) && (n = s), (a < r || isNaN(r)) && (r = a), f >= 0 ? (o = (t.min.z - d.z) * f, c = (t.max.z - d.z) * f) : (o = (t.max.z - d.z) * f, c = (t.min.z - d.z) * f), n > c || o > r) || ((o > n || n !== n) && (n = o), (c < r || r !== r) && (r = c), r < 0) ? null : this.at(n >= 0 ? n : r, e);
  }
  /**
   * Returns `true` if this ray intersects with the given box.
   *
   * @param {Box3} box - The box to intersect.
   * @return {boolean} Whether this ray intersects with the given box or not.
   */
  intersectsBox(t) {
    return this.intersectBox(t, Pn) !== null;
  }
  /**
   * Intersects this ray with the given triangle, returning the intersection
   * point or `null` if there is no intersection.
   *
   * @param {Vector3} a - The first vertex of the triangle.
   * @param {Vector3} b - The second vertex of the triangle.
   * @param {Vector3} c - The third vertex of the triangle.
   * @param {boolean} backfaceCulling - Whether to use backface culling or not.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {?Vector3} The intersection point.
   */
  intersectTriangle(t, e, n, r, s) {
    ua.subVectors(e, t), hs.subVectors(n, t), ha.crossVectors(ua, hs);
    let a = this.direction.dot(ha), o;
    if (a > 0) {
      if (r) return null;
      o = 1;
    } else if (a < 0)
      o = -1, a = -a;
    else
      return null;
    Kn.subVectors(this.origin, t);
    const c = o * this.direction.dot(hs.crossVectors(Kn, hs));
    if (c < 0)
      return null;
    const l = o * this.direction.dot(ua.cross(Kn));
    if (l < 0 || c + l > a)
      return null;
    const u = -o * Kn.dot(ha);
    return u < 0 ? null : this.at(u / a, s);
  }
  /**
   * Transforms this ray with the given 4x4 transformation matrix.
   *
   * @param {Matrix4} matrix4 - The transformation matrix.
   * @return {Ray} A reference to this ray.
   */
  applyMatrix4(t) {
    return this.origin.applyMatrix4(t), this.direction.transformDirection(t), this;
  }
  /**
   * Returns `true` if this ray is equal with the given one.
   *
   * @param {Ray} ray - The ray to test for equality.
   * @return {boolean} Whether this ray is equal with the given one.
   */
  equals(t) {
    return t.origin.equals(this.origin) && t.direction.equals(this.direction);
  }
  /**
   * Returns a new ray with copied values from this instance.
   *
   * @return {Ray} A clone of this instance.
   */
  clone() {
    return new this.constructor().copy(this);
  }
}
class ge {
  /**
   * Constructs a new 4x4 matrix. The arguments are supposed to be
   * in row-major order. If no arguments are provided, the constructor
   * initializes the matrix as an identity matrix.
   *
   * @param {number} [n11] - 1-1 matrix element.
   * @param {number} [n12] - 1-2 matrix element.
   * @param {number} [n13] - 1-3 matrix element.
   * @param {number} [n14] - 1-4 matrix element.
   * @param {number} [n21] - 2-1 matrix element.
   * @param {number} [n22] - 2-2 matrix element.
   * @param {number} [n23] - 2-3 matrix element.
   * @param {number} [n24] - 2-4 matrix element.
   * @param {number} [n31] - 3-1 matrix element.
   * @param {number} [n32] - 3-2 matrix element.
   * @param {number} [n33] - 3-3 matrix element.
   * @param {number} [n34] - 3-4 matrix element.
   * @param {number} [n41] - 4-1 matrix element.
   * @param {number} [n42] - 4-2 matrix element.
   * @param {number} [n43] - 4-3 matrix element.
   * @param {number} [n44] - 4-4 matrix element.
   */
  constructor(t, e, n, r, s, a, o, c, l, u, f, d, p, _, y, g) {
    ge.prototype.isMatrix4 = !0, this.elements = [
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1
    ], t !== void 0 && this.set(t, e, n, r, s, a, o, c, l, u, f, d, p, _, y, g);
  }
  /**
   * Sets the elements of the matrix.The arguments are supposed to be
   * in row-major order.
   *
   * @param {number} [n11] - 1-1 matrix element.
   * @param {number} [n12] - 1-2 matrix element.
   * @param {number} [n13] - 1-3 matrix element.
   * @param {number} [n14] - 1-4 matrix element.
   * @param {number} [n21] - 2-1 matrix element.
   * @param {number} [n22] - 2-2 matrix element.
   * @param {number} [n23] - 2-3 matrix element.
   * @param {number} [n24] - 2-4 matrix element.
   * @param {number} [n31] - 3-1 matrix element.
   * @param {number} [n32] - 3-2 matrix element.
   * @param {number} [n33] - 3-3 matrix element.
   * @param {number} [n34] - 3-4 matrix element.
   * @param {number} [n41] - 4-1 matrix element.
   * @param {number} [n42] - 4-2 matrix element.
   * @param {number} [n43] - 4-3 matrix element.
   * @param {number} [n44] - 4-4 matrix element.
   * @return {Matrix4} A reference to this matrix.
   */
  set(t, e, n, r, s, a, o, c, l, u, f, d, p, _, y, g) {
    const m = this.elements;
    return m[0] = t, m[4] = e, m[8] = n, m[12] = r, m[1] = s, m[5] = a, m[9] = o, m[13] = c, m[2] = l, m[6] = u, m[10] = f, m[14] = d, m[3] = p, m[7] = _, m[11] = y, m[15] = g, this;
  }
  /**
   * Sets this matrix to the 4x4 identity matrix.
   *
   * @return {Matrix4} A reference to this matrix.
   */
  identity() {
    return this.set(
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Returns a matrix with copied values from this instance.
   *
   * @return {Matrix4} A clone of this instance.
   */
  clone() {
    return new ge().fromArray(this.elements);
  }
  /**
   * Copies the values of the given matrix to this instance.
   *
   * @param {Matrix4} m - The matrix to copy.
   * @return {Matrix4} A reference to this matrix.
   */
  copy(t) {
    const e = this.elements, n = t.elements;
    return e[0] = n[0], e[1] = n[1], e[2] = n[2], e[3] = n[3], e[4] = n[4], e[5] = n[5], e[6] = n[6], e[7] = n[7], e[8] = n[8], e[9] = n[9], e[10] = n[10], e[11] = n[11], e[12] = n[12], e[13] = n[13], e[14] = n[14], e[15] = n[15], this;
  }
  /**
   * Copies the translation component of the given matrix
   * into this matrix's translation component.
   *
   * @param {Matrix4} m - The matrix to copy the translation component.
   * @return {Matrix4} A reference to this matrix.
   */
  copyPosition(t) {
    const e = this.elements, n = t.elements;
    return e[12] = n[12], e[13] = n[13], e[14] = n[14], this;
  }
  /**
   * Set the upper 3x3 elements of this matrix to the values of given 3x3 matrix.
   *
   * @param {Matrix3} m - The 3x3 matrix.
   * @return {Matrix4} A reference to this matrix.
   */
  setFromMatrix3(t) {
    const e = t.elements;
    return this.set(
      e[0],
      e[3],
      e[6],
      0,
      e[1],
      e[4],
      e[7],
      0,
      e[2],
      e[5],
      e[8],
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Extracts the basis of this matrix into the three axis vectors provided.
   *
   * @param {Vector3} xAxis - The basis's x axis.
   * @param {Vector3} yAxis - The basis's y axis.
   * @param {Vector3} zAxis - The basis's z axis.
   * @return {Matrix4} A reference to this matrix.
   */
  extractBasis(t, e, n) {
    return t.setFromMatrixColumn(this, 0), e.setFromMatrixColumn(this, 1), n.setFromMatrixColumn(this, 2), this;
  }
  /**
   * Sets the given basis vectors to this matrix.
   *
   * @param {Vector3} xAxis - The basis's x axis.
   * @param {Vector3} yAxis - The basis's y axis.
   * @param {Vector3} zAxis - The basis's z axis.
   * @return {Matrix4} A reference to this matrix.
   */
  makeBasis(t, e, n) {
    return this.set(
      t.x,
      e.x,
      n.x,
      0,
      t.y,
      e.y,
      n.y,
      0,
      t.z,
      e.z,
      n.z,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Extracts the rotation component of the given matrix
   * into this matrix's rotation component.
   *
   * Note: This method does not support reflection matrices.
   *
   * @param {Matrix4} m - The matrix.
   * @return {Matrix4} A reference to this matrix.
   */
  extractRotation(t) {
    const e = this.elements, n = t.elements, r = 1 / qi.setFromMatrixColumn(t, 0).length(), s = 1 / qi.setFromMatrixColumn(t, 1).length(), a = 1 / qi.setFromMatrixColumn(t, 2).length();
    return e[0] = n[0] * r, e[1] = n[1] * r, e[2] = n[2] * r, e[3] = 0, e[4] = n[4] * s, e[5] = n[5] * s, e[6] = n[6] * s, e[7] = 0, e[8] = n[8] * a, e[9] = n[9] * a, e[10] = n[10] * a, e[11] = 0, e[12] = 0, e[13] = 0, e[14] = 0, e[15] = 1, this;
  }
  /**
   * Sets the rotation component (the upper left 3x3 matrix) of this matrix to
   * the rotation specified by the given Euler angles. The rest of
   * the matrix is set to the identity. Depending on the {@link Euler#order},
   * there are six possible outcomes. See [this page]{@link https://en.wikipedia.org/wiki/Euler_angles#Rotation_matrix}
   * for a complete list.
   *
   * @param {Euler} euler - The Euler angles.
   * @return {Matrix4} A reference to this matrix.
   */
  makeRotationFromEuler(t) {
    const e = this.elements, n = t.x, r = t.y, s = t.z, a = Math.cos(n), o = Math.sin(n), c = Math.cos(r), l = Math.sin(r), u = Math.cos(s), f = Math.sin(s);
    if (t.order === "XYZ") {
      const d = a * u, p = a * f, _ = o * u, y = o * f;
      e[0] = c * u, e[4] = -c * f, e[8] = l, e[1] = p + _ * l, e[5] = d - y * l, e[9] = -o * c, e[2] = y - d * l, e[6] = _ + p * l, e[10] = a * c;
    } else if (t.order === "YXZ") {
      const d = c * u, p = c * f, _ = l * u, y = l * f;
      e[0] = d + y * o, e[4] = _ * o - p, e[8] = a * l, e[1] = a * f, e[5] = a * u, e[9] = -o, e[2] = p * o - _, e[6] = y + d * o, e[10] = a * c;
    } else if (t.order === "ZXY") {
      const d = c * u, p = c * f, _ = l * u, y = l * f;
      e[0] = d - y * o, e[4] = -a * f, e[8] = _ + p * o, e[1] = p + _ * o, e[5] = a * u, e[9] = y - d * o, e[2] = -a * l, e[6] = o, e[10] = a * c;
    } else if (t.order === "ZYX") {
      const d = a * u, p = a * f, _ = o * u, y = o * f;
      e[0] = c * u, e[4] = _ * l - p, e[8] = d * l + y, e[1] = c * f, e[5] = y * l + d, e[9] = p * l - _, e[2] = -l, e[6] = o * c, e[10] = a * c;
    } else if (t.order === "YZX") {
      const d = a * c, p = a * l, _ = o * c, y = o * l;
      e[0] = c * u, e[4] = y - d * f, e[8] = _ * f + p, e[1] = f, e[5] = a * u, e[9] = -o * u, e[2] = -l * u, e[6] = p * f + _, e[10] = d - y * f;
    } else if (t.order === "XZY") {
      const d = a * c, p = a * l, _ = o * c, y = o * l;
      e[0] = c * u, e[4] = -f, e[8] = l * u, e[1] = d * f + y, e[5] = a * u, e[9] = p * f - _, e[2] = _ * f - p, e[6] = o * u, e[10] = y * f + d;
    }
    return e[3] = 0, e[7] = 0, e[11] = 0, e[12] = 0, e[13] = 0, e[14] = 0, e[15] = 1, this;
  }
  /**
   * Sets the rotation component of this matrix to the rotation specified by
   * the given Quaternion as outlined [here]{@link https://en.wikipedia.org/wiki/Rotation_matrix#Quaternion}
   * The rest of the matrix is set to the identity.
   *
   * @param {Quaternion} q - The Quaternion.
   * @return {Matrix4} A reference to this matrix.
   */
  makeRotationFromQuaternion(t) {
    return this.compose(fh, t, dh);
  }
  /**
   * Sets the rotation component of the transformation matrix, looking from `eye` towards
   * `target`, and oriented by the up-direction.
   *
   * @param {Vector3} eye - The eye vector.
   * @param {Vector3} target - The target vector.
   * @param {Vector3} up - The up vector.
   * @return {Matrix4} A reference to this matrix.
   */
  lookAt(t, e, n) {
    const r = this.elements;
    return $e.subVectors(t, e), $e.lengthSq() === 0 && ($e.z = 1), $e.normalize(), Zn.crossVectors(n, $e), Zn.lengthSq() === 0 && (Math.abs(n.z) === 1 ? $e.x += 1e-4 : $e.z += 1e-4, $e.normalize(), Zn.crossVectors(n, $e)), Zn.normalize(), fs.crossVectors($e, Zn), r[0] = Zn.x, r[4] = fs.x, r[8] = $e.x, r[1] = Zn.y, r[5] = fs.y, r[9] = $e.y, r[2] = Zn.z, r[6] = fs.z, r[10] = $e.z, this;
  }
  /**
   * Post-multiplies this matrix by the given 4x4 matrix.
   *
   * @param {Matrix4} m - The matrix to multiply with.
   * @return {Matrix4} A reference to this matrix.
   */
  multiply(t) {
    return this.multiplyMatrices(this, t);
  }
  /**
   * Pre-multiplies this matrix by the given 4x4 matrix.
   *
   * @param {Matrix4} m - The matrix to multiply with.
   * @return {Matrix4} A reference to this matrix.
   */
  premultiply(t) {
    return this.multiplyMatrices(t, this);
  }
  /**
   * Multiples the given 4x4 matrices and stores the result
   * in this matrix.
   *
   * @param {Matrix4} a - The first matrix.
   * @param {Matrix4} b - The second matrix.
   * @return {Matrix4} A reference to this matrix.
   */
  multiplyMatrices(t, e) {
    const n = t.elements, r = e.elements, s = this.elements, a = n[0], o = n[4], c = n[8], l = n[12], u = n[1], f = n[5], d = n[9], p = n[13], _ = n[2], y = n[6], g = n[10], m = n[14], b = n[3], T = n[7], E = n[11], h = n[15], v = r[0], x = r[4], A = r[8], M = r[12], S = r[1], R = r[5], P = r[9], O = r[13], D = r[2], N = r[6], F = r[10], $ = r[14], U = r[3], z = r[7], G = r[11], B = r[15];
    return s[0] = a * v + o * S + c * D + l * U, s[4] = a * x + o * R + c * N + l * z, s[8] = a * A + o * P + c * F + l * G, s[12] = a * M + o * O + c * $ + l * B, s[1] = u * v + f * S + d * D + p * U, s[5] = u * x + f * R + d * N + p * z, s[9] = u * A + f * P + d * F + p * G, s[13] = u * M + f * O + d * $ + p * B, s[2] = _ * v + y * S + g * D + m * U, s[6] = _ * x + y * R + g * N + m * z, s[10] = _ * A + y * P + g * F + m * G, s[14] = _ * M + y * O + g * $ + m * B, s[3] = b * v + T * S + E * D + h * U, s[7] = b * x + T * R + E * N + h * z, s[11] = b * A + T * P + E * F + h * G, s[15] = b * M + T * O + E * $ + h * B, this;
  }
  /**
   * Multiplies every component of the matrix by the given scalar.
   *
   * @param {number} s - The scalar.
   * @return {Matrix4} A reference to this matrix.
   */
  multiplyScalar(t) {
    const e = this.elements;
    return e[0] *= t, e[4] *= t, e[8] *= t, e[12] *= t, e[1] *= t, e[5] *= t, e[9] *= t, e[13] *= t, e[2] *= t, e[6] *= t, e[10] *= t, e[14] *= t, e[3] *= t, e[7] *= t, e[11] *= t, e[15] *= t, this;
  }
  /**
   * Computes and returns the determinant of this matrix.
   *
   * Based on the method outlined [here]{@link http://www.euclideanspace.com/maths/algebra/matrix/functions/inverse/fourD/index.html}.
   *
   * @return {number} The determinant.
   */
  determinant() {
    const t = this.elements, e = t[0], n = t[4], r = t[8], s = t[12], a = t[1], o = t[5], c = t[9], l = t[13], u = t[2], f = t[6], d = t[10], p = t[14], _ = t[3], y = t[7], g = t[11], m = t[15];
    return _ * (+s * c * f - r * l * f - s * o * d + n * l * d + r * o * p - n * c * p) + y * (+e * c * p - e * l * d + s * a * d - r * a * p + r * l * u - s * c * u) + g * (+e * l * f - e * o * p - s * a * f + n * a * p + s * o * u - n * l * u) + m * (-r * o * u - e * c * f + e * o * d + r * a * f - n * a * d + n * c * u);
  }
  /**
   * Transposes this matrix in place.
   *
   * @return {Matrix4} A reference to this matrix.
   */
  transpose() {
    const t = this.elements;
    let e;
    return e = t[1], t[1] = t[4], t[4] = e, e = t[2], t[2] = t[8], t[8] = e, e = t[6], t[6] = t[9], t[9] = e, e = t[3], t[3] = t[12], t[12] = e, e = t[7], t[7] = t[13], t[13] = e, e = t[11], t[11] = t[14], t[14] = e, this;
  }
  /**
   * Sets the position component for this matrix from the given vector,
   * without affecting the rest of the matrix.
   *
   * @param {number|Vector3} x - The x component of the vector or alternatively the vector object.
   * @param {number} y - The y component of the vector.
   * @param {number} z - The z component of the vector.
   * @return {Matrix4} A reference to this matrix.
   */
  setPosition(t, e, n) {
    const r = this.elements;
    return t.isVector3 ? (r[12] = t.x, r[13] = t.y, r[14] = t.z) : (r[12] = t, r[13] = e, r[14] = n), this;
  }
  /**
   * Inverts this matrix, using the [analytic method]{@link https://en.wikipedia.org/wiki/Invertible_matrix#Analytic_solution}.
   * You can not invert with a determinant of zero. If you attempt this, the method produces
   * a zero matrix instead.
   *
   * @return {Matrix4} A reference to this matrix.
   */
  invert() {
    const t = this.elements, e = t[0], n = t[1], r = t[2], s = t[3], a = t[4], o = t[5], c = t[6], l = t[7], u = t[8], f = t[9], d = t[10], p = t[11], _ = t[12], y = t[13], g = t[14], m = t[15], b = f * g * l - y * d * l + y * c * p - o * g * p - f * c * m + o * d * m, T = _ * d * l - u * g * l - _ * c * p + a * g * p + u * c * m - a * d * m, E = u * y * l - _ * f * l + _ * o * p - a * y * p - u * o * m + a * f * m, h = _ * f * c - u * y * c - _ * o * d + a * y * d + u * o * g - a * f * g, v = e * b + n * T + r * E + s * h;
    if (v === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    const x = 1 / v;
    return t[0] = b * x, t[1] = (y * d * s - f * g * s - y * r * p + n * g * p + f * r * m - n * d * m) * x, t[2] = (o * g * s - y * c * s + y * r * l - n * g * l - o * r * m + n * c * m) * x, t[3] = (f * c * s - o * d * s - f * r * l + n * d * l + o * r * p - n * c * p) * x, t[4] = T * x, t[5] = (u * g * s - _ * d * s + _ * r * p - e * g * p - u * r * m + e * d * m) * x, t[6] = (_ * c * s - a * g * s - _ * r * l + e * g * l + a * r * m - e * c * m) * x, t[7] = (a * d * s - u * c * s + u * r * l - e * d * l - a * r * p + e * c * p) * x, t[8] = E * x, t[9] = (_ * f * s - u * y * s - _ * n * p + e * y * p + u * n * m - e * f * m) * x, t[10] = (a * y * s - _ * o * s + _ * n * l - e * y * l - a * n * m + e * o * m) * x, t[11] = (u * o * s - a * f * s - u * n * l + e * f * l + a * n * p - e * o * p) * x, t[12] = h * x, t[13] = (u * y * r - _ * f * r + _ * n * d - e * y * d - u * n * g + e * f * g) * x, t[14] = (_ * o * r - a * y * r - _ * n * c + e * y * c + a * n * g - e * o * g) * x, t[15] = (a * f * r - u * o * r + u * n * c - e * f * c - a * n * d + e * o * d) * x, this;
  }
  /**
   * Multiplies the columns of this matrix by the given vector.
   *
   * @param {Vector3} v - The scale vector.
   * @return {Matrix4} A reference to this matrix.
   */
  scale(t) {
    const e = this.elements, n = t.x, r = t.y, s = t.z;
    return e[0] *= n, e[4] *= r, e[8] *= s, e[1] *= n, e[5] *= r, e[9] *= s, e[2] *= n, e[6] *= r, e[10] *= s, e[3] *= n, e[7] *= r, e[11] *= s, this;
  }
  /**
   * Gets the maximum scale value of the three axes.
   *
   * @return {number} The maximum scale.
   */
  getMaxScaleOnAxis() {
    const t = this.elements, e = t[0] * t[0] + t[1] * t[1] + t[2] * t[2], n = t[4] * t[4] + t[5] * t[5] + t[6] * t[6], r = t[8] * t[8] + t[9] * t[9] + t[10] * t[10];
    return Math.sqrt(Math.max(e, n, r));
  }
  /**
   * Sets this matrix as a translation transform from the given vector.
   *
   * @param {number|Vector3} x - The amount to translate in the X axis or alternatively a translation vector.
   * @param {number} y - The amount to translate in the Y axis.
   * @param {number} z - The amount to translate in the z axis.
   * @return {Matrix4} A reference to this matrix.
   */
  makeTranslation(t, e, n) {
    return t.isVector3 ? this.set(
      1,
      0,
      0,
      t.x,
      0,
      1,
      0,
      t.y,
      0,
      0,
      1,
      t.z,
      0,
      0,
      0,
      1
    ) : this.set(
      1,
      0,
      0,
      t,
      0,
      1,
      0,
      e,
      0,
      0,
      1,
      n,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Sets this matrix as a rotational transformation around the X axis by
   * the given angle.
   *
   * @param {number} theta - The rotation in radians.
   * @return {Matrix4} A reference to this matrix.
   */
  makeRotationX(t) {
    const e = Math.cos(t), n = Math.sin(t);
    return this.set(
      1,
      0,
      0,
      0,
      0,
      e,
      -n,
      0,
      0,
      n,
      e,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Sets this matrix as a rotational transformation around the Y axis by
   * the given angle.
   *
   * @param {number} theta - The rotation in radians.
   * @return {Matrix4} A reference to this matrix.
   */
  makeRotationY(t) {
    const e = Math.cos(t), n = Math.sin(t);
    return this.set(
      e,
      0,
      n,
      0,
      0,
      1,
      0,
      0,
      -n,
      0,
      e,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Sets this matrix as a rotational transformation around the Z axis by
   * the given angle.
   *
   * @param {number} theta - The rotation in radians.
   * @return {Matrix4} A reference to this matrix.
   */
  makeRotationZ(t) {
    const e = Math.cos(t), n = Math.sin(t);
    return this.set(
      e,
      -n,
      0,
      0,
      n,
      e,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Sets this matrix as a rotational transformation around the given axis by
   * the given angle.
   *
   * This is a somewhat controversial but mathematically sound alternative to
   * rotating via Quaternions. See the discussion [here]{@link https://www.gamedev.net/articles/programming/math-and-physics/do-we-really-need-quaternions-r1199}.
   *
   * @param {Vector3} axis - The normalized rotation axis.
   * @param {number} angle - The rotation in radians.
   * @return {Matrix4} A reference to this matrix.
   */
  makeRotationAxis(t, e) {
    const n = Math.cos(e), r = Math.sin(e), s = 1 - n, a = t.x, o = t.y, c = t.z, l = s * a, u = s * o;
    return this.set(
      l * a + n,
      l * o - r * c,
      l * c + r * o,
      0,
      l * o + r * c,
      u * o + n,
      u * c - r * a,
      0,
      l * c - r * o,
      u * c + r * a,
      s * c * c + n,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Sets this matrix as a scale transformation.
   *
   * @param {number} x - The amount to scale in the X axis.
   * @param {number} y - The amount to scale in the Y axis.
   * @param {number} z - The amount to scale in the Z axis.
   * @return {Matrix4} A reference to this matrix.
   */
  makeScale(t, e, n) {
    return this.set(
      t,
      0,
      0,
      0,
      0,
      e,
      0,
      0,
      0,
      0,
      n,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Sets this matrix as a shear transformation.
   *
   * @param {number} xy - The amount to shear X by Y.
   * @param {number} xz - The amount to shear X by Z.
   * @param {number} yx - The amount to shear Y by X.
   * @param {number} yz - The amount to shear Y by Z.
   * @param {number} zx - The amount to shear Z by X.
   * @param {number} zy - The amount to shear Z by Y.
   * @return {Matrix4} A reference to this matrix.
   */
  makeShear(t, e, n, r, s, a) {
    return this.set(
      1,
      n,
      s,
      0,
      t,
      1,
      a,
      0,
      e,
      r,
      1,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  /**
   * Sets this matrix to the transformation composed of the given position,
   * rotation (Quaternion) and scale.
   *
   * @param {Vector3} position - The position vector.
   * @param {Quaternion} quaternion - The rotation as a Quaternion.
   * @param {Vector3} scale - The scale vector.
   * @return {Matrix4} A reference to this matrix.
   */
  compose(t, e, n) {
    const r = this.elements, s = e._x, a = e._y, o = e._z, c = e._w, l = s + s, u = a + a, f = o + o, d = s * l, p = s * u, _ = s * f, y = a * u, g = a * f, m = o * f, b = c * l, T = c * u, E = c * f, h = n.x, v = n.y, x = n.z;
    return r[0] = (1 - (y + m)) * h, r[1] = (p + E) * h, r[2] = (_ - T) * h, r[3] = 0, r[4] = (p - E) * v, r[5] = (1 - (d + m)) * v, r[6] = (g + b) * v, r[7] = 0, r[8] = (_ + T) * x, r[9] = (g - b) * x, r[10] = (1 - (d + y)) * x, r[11] = 0, r[12] = t.x, r[13] = t.y, r[14] = t.z, r[15] = 1, this;
  }
  /**
   * Decomposes this matrix into its position, rotation and scale components
   * and provides the result in the given objects.
   *
   * Note: Not all matrices are decomposable in this way. For example, if an
   * object has a non-uniformly scaled parent, then the object's world matrix
   * may not be decomposable, and this method may not be appropriate.
   *
   * @param {Vector3} position - The position vector.
   * @param {Quaternion} quaternion - The rotation as a Quaternion.
   * @param {Vector3} scale - The scale vector.
   * @return {Matrix4} A reference to this matrix.
   */
  decompose(t, e, n) {
    const r = this.elements;
    let s = qi.set(r[0], r[1], r[2]).length();
    const a = qi.set(r[4], r[5], r[6]).length(), o = qi.set(r[8], r[9], r[10]).length();
    this.determinant() < 0 && (s = -s), t.x = r[12], t.y = r[13], t.z = r[14], ln.copy(this);
    const l = 1 / s, u = 1 / a, f = 1 / o;
    return ln.elements[0] *= l, ln.elements[1] *= l, ln.elements[2] *= l, ln.elements[4] *= u, ln.elements[5] *= u, ln.elements[6] *= u, ln.elements[8] *= f, ln.elements[9] *= f, ln.elements[10] *= f, e.setFromRotationMatrix(ln), n.x = s, n.y = a, n.z = o, this;
  }
  /**
  	 * Creates a perspective projection matrix. This is used internally by
  	 * {@link PerspectiveCamera#updateProjectionMatrix}.
  
  	 * @param {number} left - Left boundary of the viewing frustum at the near plane.
  	 * @param {number} right - Right boundary of the viewing frustum at the near plane.
  	 * @param {number} top - Top boundary of the viewing frustum at the near plane.
  	 * @param {number} bottom - Bottom boundary of the viewing frustum at the near plane.
  	 * @param {number} near - The distance from the camera to the near plane.
  	 * @param {number} far - The distance from the camera to the far plane.
  	 * @param {(WebGLCoordinateSystem|WebGPUCoordinateSystem)} [coordinateSystem=WebGLCoordinateSystem] - The coordinate system.
  	 * @param {boolean} [reversedDepth=false] - Whether to use a reversed depth.
  	 * @return {Matrix4} A reference to this matrix.
  	 */
  makePerspective(t, e, n, r, s, a, o = Tn, c = !1) {
    const l = this.elements, u = 2 * s / (e - t), f = 2 * s / (n - r), d = (e + t) / (e - t), p = (n + r) / (n - r);
    let _, y;
    if (c)
      _ = s / (a - s), y = a * s / (a - s);
    else if (o === Tn)
      _ = -(a + s) / (a - s), y = -2 * a * s / (a - s);
    else if (o === ks)
      _ = -a / (a - s), y = -a * s / (a - s);
    else
      throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: " + o);
    return l[0] = u, l[4] = 0, l[8] = d, l[12] = 0, l[1] = 0, l[5] = f, l[9] = p, l[13] = 0, l[2] = 0, l[6] = 0, l[10] = _, l[14] = y, l[3] = 0, l[7] = 0, l[11] = -1, l[15] = 0, this;
  }
  /**
  	 * Creates a orthographic projection matrix. This is used internally by
  	 * {@link OrthographicCamera#updateProjectionMatrix}.
  
  	 * @param {number} left - Left boundary of the viewing frustum at the near plane.
  	 * @param {number} right - Right boundary of the viewing frustum at the near plane.
  	 * @param {number} top - Top boundary of the viewing frustum at the near plane.
  	 * @param {number} bottom - Bottom boundary of the viewing frustum at the near plane.
  	 * @param {number} near - The distance from the camera to the near plane.
  	 * @param {number} far - The distance from the camera to the far plane.
  	 * @param {(WebGLCoordinateSystem|WebGPUCoordinateSystem)} [coordinateSystem=WebGLCoordinateSystem] - The coordinate system.
  	 * @param {boolean} [reversedDepth=false] - Whether to use a reversed depth.
  	 * @return {Matrix4} A reference to this matrix.
  	 */
  makeOrthographic(t, e, n, r, s, a, o = Tn, c = !1) {
    const l = this.elements, u = 2 / (e - t), f = 2 / (n - r), d = -(e + t) / (e - t), p = -(n + r) / (n - r);
    let _, y;
    if (c)
      _ = 1 / (a - s), y = a / (a - s);
    else if (o === Tn)
      _ = -2 / (a - s), y = -(a + s) / (a - s);
    else if (o === ks)
      _ = -1 / (a - s), y = -s / (a - s);
    else
      throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: " + o);
    return l[0] = u, l[4] = 0, l[8] = 0, l[12] = d, l[1] = 0, l[5] = f, l[9] = 0, l[13] = p, l[2] = 0, l[6] = 0, l[10] = _, l[14] = y, l[3] = 0, l[7] = 0, l[11] = 0, l[15] = 1, this;
  }
  /**
   * Returns `true` if this matrix is equal with the given one.
   *
   * @param {Matrix4} matrix - The matrix to test for equality.
   * @return {boolean} Whether this matrix is equal with the given one.
   */
  equals(t) {
    const e = this.elements, n = t.elements;
    for (let r = 0; r < 16; r++)
      if (e[r] !== n[r]) return !1;
    return !0;
  }
  /**
   * Sets the elements of the matrix from the given array.
   *
   * @param {Array<number>} array - The matrix elements in column-major order.
   * @param {number} [offset=0] - Index of the first element in the array.
   * @return {Matrix4} A reference to this matrix.
   */
  fromArray(t, e = 0) {
    for (let n = 0; n < 16; n++)
      this.elements[n] = t[n + e];
    return this;
  }
  /**
   * Writes the elements of this matrix to the given array. If no array is provided,
   * the method returns a new instance.
   *
   * @param {Array<number>} [array=[]] - The target array holding the matrix elements in column-major order.
   * @param {number} [offset=0] - Index of the first element in the array.
   * @return {Array<number>} The matrix elements in column-major order.
   */
  toArray(t = [], e = 0) {
    const n = this.elements;
    return t[e] = n[0], t[e + 1] = n[1], t[e + 2] = n[2], t[e + 3] = n[3], t[e + 4] = n[4], t[e + 5] = n[5], t[e + 6] = n[6], t[e + 7] = n[7], t[e + 8] = n[8], t[e + 9] = n[9], t[e + 10] = n[10], t[e + 11] = n[11], t[e + 12] = n[12], t[e + 13] = n[13], t[e + 14] = n[14], t[e + 15] = n[15], t;
  }
}
const qi = /* @__PURE__ */ new W(), ln = /* @__PURE__ */ new ge(), fh = /* @__PURE__ */ new W(0, 0, 0), dh = /* @__PURE__ */ new W(1, 1, 1), Zn = /* @__PURE__ */ new W(), fs = /* @__PURE__ */ new W(), $e = /* @__PURE__ */ new W(), lc = /* @__PURE__ */ new ge(), uc = /* @__PURE__ */ new es();
class Vn {
  /**
   * Constructs a new euler instance.
   *
   * @param {number} [x=0] - The angle of the x axis in radians.
   * @param {number} [y=0] - The angle of the y axis in radians.
   * @param {number} [z=0] - The angle of the z axis in radians.
   * @param {string} [order=Euler.DEFAULT_ORDER] - A string representing the order that the rotations are applied.
   */
  constructor(t = 0, e = 0, n = 0, r = Vn.DEFAULT_ORDER) {
    this.isEuler = !0, this._x = t, this._y = e, this._z = n, this._order = r;
  }
  /**
   * The angle of the x axis in radians.
   *
   * @type {number}
   * @default 0
   */
  get x() {
    return this._x;
  }
  set x(t) {
    this._x = t, this._onChangeCallback();
  }
  /**
   * The angle of the y axis in radians.
   *
   * @type {number}
   * @default 0
   */
  get y() {
    return this._y;
  }
  set y(t) {
    this._y = t, this._onChangeCallback();
  }
  /**
   * The angle of the z axis in radians.
   *
   * @type {number}
   * @default 0
   */
  get z() {
    return this._z;
  }
  set z(t) {
    this._z = t, this._onChangeCallback();
  }
  /**
   * A string representing the order that the rotations are applied.
   *
   * @type {string}
   * @default 'XYZ'
   */
  get order() {
    return this._order;
  }
  set order(t) {
    this._order = t, this._onChangeCallback();
  }
  /**
   * Sets the Euler components.
   *
   * @param {number} x - The angle of the x axis in radians.
   * @param {number} y - The angle of the y axis in radians.
   * @param {number} z - The angle of the z axis in radians.
   * @param {string} [order] - A string representing the order that the rotations are applied.
   * @return {Euler} A reference to this Euler instance.
   */
  set(t, e, n, r = this._order) {
    return this._x = t, this._y = e, this._z = n, this._order = r, this._onChangeCallback(), this;
  }
  /**
   * Returns a new Euler instance with copied values from this instance.
   *
   * @return {Euler} A clone of this instance.
   */
  clone() {
    return new this.constructor(this._x, this._y, this._z, this._order);
  }
  /**
   * Copies the values of the given Euler instance to this instance.
   *
   * @param {Euler} euler - The Euler instance to copy.
   * @return {Euler} A reference to this Euler instance.
   */
  copy(t) {
    return this._x = t._x, this._y = t._y, this._z = t._z, this._order = t._order, this._onChangeCallback(), this;
  }
  /**
   * Sets the angles of this Euler instance from a pure rotation matrix.
   *
   * @param {Matrix4} m - A 4x4 matrix of which the upper 3x3 of matrix is a pure rotation matrix (i.e. unscaled).
   * @param {string} [order] - A string representing the order that the rotations are applied.
   * @param {boolean} [update=true] - Whether the internal `onChange` callback should be executed or not.
   * @return {Euler} A reference to this Euler instance.
   */
  setFromRotationMatrix(t, e = this._order, n = !0) {
    const r = t.elements, s = r[0], a = r[4], o = r[8], c = r[1], l = r[5], u = r[9], f = r[2], d = r[6], p = r[10];
    switch (e) {
      case "XYZ":
        this._y = Math.asin(Qt(o, -1, 1)), Math.abs(o) < 0.9999999 ? (this._x = Math.atan2(-u, p), this._z = Math.atan2(-a, s)) : (this._x = Math.atan2(d, l), this._z = 0);
        break;
      case "YXZ":
        this._x = Math.asin(-Qt(u, -1, 1)), Math.abs(u) < 0.9999999 ? (this._y = Math.atan2(o, p), this._z = Math.atan2(c, l)) : (this._y = Math.atan2(-f, s), this._z = 0);
        break;
      case "ZXY":
        this._x = Math.asin(Qt(d, -1, 1)), Math.abs(d) < 0.9999999 ? (this._y = Math.atan2(-f, p), this._z = Math.atan2(-a, l)) : (this._y = 0, this._z = Math.atan2(c, s));
        break;
      case "ZYX":
        this._y = Math.asin(-Qt(f, -1, 1)), Math.abs(f) < 0.9999999 ? (this._x = Math.atan2(d, p), this._z = Math.atan2(c, s)) : (this._x = 0, this._z = Math.atan2(-a, l));
        break;
      case "YZX":
        this._z = Math.asin(Qt(c, -1, 1)), Math.abs(c) < 0.9999999 ? (this._x = Math.atan2(-u, l), this._y = Math.atan2(-f, s)) : (this._x = 0, this._y = Math.atan2(o, p));
        break;
      case "XZY":
        this._z = Math.asin(-Qt(a, -1, 1)), Math.abs(a) < 0.9999999 ? (this._x = Math.atan2(d, l), this._y = Math.atan2(o, s)) : (this._x = Math.atan2(-u, p), this._y = 0);
        break;
      default:
        console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: " + e);
    }
    return this._order = e, n === !0 && this._onChangeCallback(), this;
  }
  /**
   * Sets the angles of this Euler instance from a normalized quaternion.
   *
   * @param {Quaternion} q - A normalized Quaternion.
   * @param {string} [order] - A string representing the order that the rotations are applied.
   * @param {boolean} [update=true] - Whether the internal `onChange` callback should be executed or not.
   * @return {Euler} A reference to this Euler instance.
   */
  setFromQuaternion(t, e, n) {
    return lc.makeRotationFromQuaternion(t), this.setFromRotationMatrix(lc, e, n);
  }
  /**
   * Sets the angles of this Euler instance from the given vector.
   *
   * @param {Vector3} v - The vector.
   * @param {string} [order] - A string representing the order that the rotations are applied.
   * @return {Euler} A reference to this Euler instance.
   */
  setFromVector3(t, e = this._order) {
    return this.set(t.x, t.y, t.z, e);
  }
  /**
   * Resets the euler angle with a new order by creating a quaternion from this
   * euler angle and then setting this euler angle with the quaternion and the
   * new order.
   *
   * Warning: This discards revolution information.
   *
   * @param {string} [newOrder] - A string representing the new order that the rotations are applied.
   * @return {Euler} A reference to this Euler instance.
   */
  reorder(t) {
    return uc.setFromEuler(this), this.setFromQuaternion(uc, t);
  }
  /**
   * Returns `true` if this Euler instance is equal with the given one.
   *
   * @param {Euler} euler - The Euler instance to test for equality.
   * @return {boolean} Whether this Euler instance is equal with the given one.
   */
  equals(t) {
    return t._x === this._x && t._y === this._y && t._z === this._z && t._order === this._order;
  }
  /**
   * Sets this Euler instance's components to values from the given array. The first three
   * entries of the array are assign to the x,y and z components. An optional fourth entry
   * defines the Euler order.
   *
   * @param {Array<number,number,number,?string>} array - An array holding the Euler component values.
   * @return {Euler} A reference to this Euler instance.
   */
  fromArray(t) {
    return this._x = t[0], this._y = t[1], this._z = t[2], t[3] !== void 0 && (this._order = t[3]), this._onChangeCallback(), this;
  }
  /**
   * Writes the components of this Euler instance to the given array. If no array is provided,
   * the method returns a new instance.
   *
   * @param {Array<number,number,number,string>} [array=[]] - The target array holding the Euler components.
   * @param {number} [offset=0] - Index of the first element in the array.
   * @return {Array<number,number,number,string>} The Euler components.
   */
  toArray(t = [], e = 0) {
    return t[e] = this._x, t[e + 1] = this._y, t[e + 2] = this._z, t[e + 3] = this._order, t;
  }
  _onChange(t) {
    return this._onChangeCallback = t, this;
  }
  _onChangeCallback() {
  }
  *[Symbol.iterator]() {
    yield this._x, yield this._y, yield this._z, yield this._order;
  }
}
Vn.DEFAULT_ORDER = "XYZ";
class yl {
  /**
   * Constructs a new layers instance, with membership
   * initially set to layer `0`.
   */
  constructor() {
    this.mask = 1;
  }
  /**
   * Sets membership to the given layer, and remove membership all other layers.
   *
   * @param {number} layer - The layer to set.
   */
  set(t) {
    this.mask = (1 << t | 0) >>> 0;
  }
  /**
   * Adds membership of the given layer.
   *
   * @param {number} layer - The layer to enable.
   */
  enable(t) {
    this.mask |= 1 << t | 0;
  }
  /**
   * Adds membership to all layers.
   */
  enableAll() {
    this.mask = -1;
  }
  /**
   * Toggles the membership of the given layer.
   *
   * @param {number} layer - The layer to toggle.
   */
  toggle(t) {
    this.mask ^= 1 << t | 0;
  }
  /**
   * Removes membership of the given layer.
   *
   * @param {number} layer - The layer to enable.
   */
  disable(t) {
    this.mask &= ~(1 << t | 0);
  }
  /**
   * Removes the membership from all layers.
   */
  disableAll() {
    this.mask = 0;
  }
  /**
   * Returns `true` if this and the given layers object have at least one
   * layer in common.
   *
   * @param {Layers} layers - The layers to test.
   * @return {boolean } Whether this and the given layers object have at least one layer in common or not.
   */
  test(t) {
    return (this.mask & t.mask) !== 0;
  }
  /**
   * Returns `true` if the given layer is enabled.
   *
   * @param {number} layer - The layer to test.
   * @return {boolean } Whether the given layer is enabled or not.
   */
  isEnabled(t) {
    return (this.mask & (1 << t | 0)) !== 0;
  }
}
let ph = 0;
const hc = /* @__PURE__ */ new W(), Yi = /* @__PURE__ */ new es(), Ln = /* @__PURE__ */ new ge(), ds = /* @__PURE__ */ new W(), Rr = /* @__PURE__ */ new W(), mh = /* @__PURE__ */ new W(), gh = /* @__PURE__ */ new es(), fc = /* @__PURE__ */ new W(1, 0, 0), dc = /* @__PURE__ */ new W(0, 1, 0), pc = /* @__PURE__ */ new W(0, 0, 1), mc = { type: "added" }, _h = { type: "removed" }, $i = { type: "childadded", child: null }, fa = { type: "childremoved", child: null };
class We extends xr {
  /**
   * Constructs a new 3D object.
   */
  constructor() {
    super(), this.isObject3D = !0, Object.defineProperty(this, "id", { value: ph++ }), this.uuid = ts(), this.name = "", this.type = "Object3D", this.parent = null, this.children = [], this.up = We.DEFAULT_UP.clone();
    const t = new W(), e = new Vn(), n = new es(), r = new W(1, 1, 1);
    function s() {
      n.setFromEuler(e, !1);
    }
    function a() {
      e.setFromQuaternion(n, void 0, !1);
    }
    e._onChange(s), n._onChange(a), Object.defineProperties(this, {
      /**
       * Represents the object's local position.
       *
       * @name Object3D#position
       * @type {Vector3}
       * @default (0,0,0)
       */
      position: {
        configurable: !0,
        enumerable: !0,
        value: t
      },
      /**
       * Represents the object's local rotation as Euler angles, in radians.
       *
       * @name Object3D#rotation
       * @type {Euler}
       * @default (0,0,0)
       */
      rotation: {
        configurable: !0,
        enumerable: !0,
        value: e
      },
      /**
       * Represents the object's local rotation as Quaternions.
       *
       * @name Object3D#quaternion
       * @type {Quaternion}
       */
      quaternion: {
        configurable: !0,
        enumerable: !0,
        value: n
      },
      /**
       * Represents the object's local scale.
       *
       * @name Object3D#scale
       * @type {Vector3}
       * @default (1,1,1)
       */
      scale: {
        configurable: !0,
        enumerable: !0,
        value: r
      },
      /**
       * Represents the object's model-view matrix.
       *
       * @name Object3D#modelViewMatrix
       * @type {Matrix4}
       */
      modelViewMatrix: {
        value: new ge()
      },
      /**
       * Represents the object's normal matrix.
       *
       * @name Object3D#normalMatrix
       * @type {Matrix3}
       */
      normalMatrix: {
        value: new Kt()
      }
    }), this.matrix = new ge(), this.matrixWorld = new ge(), this.matrixAutoUpdate = We.DEFAULT_MATRIX_AUTO_UPDATE, this.matrixWorldAutoUpdate = We.DEFAULT_MATRIX_WORLD_AUTO_UPDATE, this.matrixWorldNeedsUpdate = !1, this.layers = new yl(), this.visible = !0, this.castShadow = !1, this.receiveShadow = !1, this.frustumCulled = !0, this.renderOrder = 0, this.animations = [], this.customDepthMaterial = void 0, this.customDistanceMaterial = void 0, this.userData = {};
  }
  /**
   * A callback that is executed immediately before a 3D object is rendered to a shadow map.
   *
   * @param {Renderer|WebGLRenderer} renderer - The renderer.
   * @param {Object3D} object - The 3D object.
   * @param {Camera} camera - The camera that is used to render the scene.
   * @param {Camera} shadowCamera - The shadow camera.
   * @param {BufferGeometry} geometry - The 3D object's geometry.
   * @param {Material} depthMaterial - The depth material.
   * @param {Object} group - The geometry group data.
   */
  onBeforeShadow() {
  }
  /**
   * A callback that is executed immediately after a 3D object is rendered to a shadow map.
   *
   * @param {Renderer|WebGLRenderer} renderer - The renderer.
   * @param {Object3D} object - The 3D object.
   * @param {Camera} camera - The camera that is used to render the scene.
   * @param {Camera} shadowCamera - The shadow camera.
   * @param {BufferGeometry} geometry - The 3D object's geometry.
   * @param {Material} depthMaterial - The depth material.
   * @param {Object} group - The geometry group data.
   */
  onAfterShadow() {
  }
  /**
   * A callback that is executed immediately before a 3D object is rendered.
   *
   * @param {Renderer|WebGLRenderer} renderer - The renderer.
   * @param {Object3D} object - The 3D object.
   * @param {Camera} camera - The camera that is used to render the scene.
   * @param {BufferGeometry} geometry - The 3D object's geometry.
   * @param {Material} material - The 3D object's material.
   * @param {Object} group - The geometry group data.
   */
  onBeforeRender() {
  }
  /**
   * A callback that is executed immediately after a 3D object is rendered.
   *
   * @param {Renderer|WebGLRenderer} renderer - The renderer.
   * @param {Object3D} object - The 3D object.
   * @param {Camera} camera - The camera that is used to render the scene.
   * @param {BufferGeometry} geometry - The 3D object's geometry.
   * @param {Material} material - The 3D object's material.
   * @param {Object} group - The geometry group data.
   */
  onAfterRender() {
  }
  /**
   * Applies the given transformation matrix to the object and updates the object's position,
   * rotation and scale.
   *
   * @param {Matrix4} matrix - The transformation matrix.
   */
  applyMatrix4(t) {
    this.matrixAutoUpdate && this.updateMatrix(), this.matrix.premultiply(t), this.matrix.decompose(this.position, this.quaternion, this.scale);
  }
  /**
   * Applies a rotation represented by given the quaternion to the 3D object.
   *
   * @param {Quaternion} q - The quaternion.
   * @return {Object3D} A reference to this instance.
   */
  applyQuaternion(t) {
    return this.quaternion.premultiply(t), this;
  }
  /**
   * Sets the given rotation represented as an axis/angle couple to the 3D object.
   *
   * @param {Vector3} axis - The (normalized) axis vector.
   * @param {number} angle - The angle in radians.
   */
  setRotationFromAxisAngle(t, e) {
    this.quaternion.setFromAxisAngle(t, e);
  }
  /**
   * Sets the given rotation represented as Euler angles to the 3D object.
   *
   * @param {Euler} euler - The Euler angles.
   */
  setRotationFromEuler(t) {
    this.quaternion.setFromEuler(t, !0);
  }
  /**
   * Sets the given rotation represented as rotation matrix to the 3D object.
   *
   * @param {Matrix4} m - Although a 4x4 matrix is expected, the upper 3x3 portion must be
   * a pure rotation matrix (i.e, unscaled).
   */
  setRotationFromMatrix(t) {
    this.quaternion.setFromRotationMatrix(t);
  }
  /**
   * Sets the given rotation represented as a Quaternion to the 3D object.
   *
   * @param {Quaternion} q - The Quaternion
   */
  setRotationFromQuaternion(t) {
    this.quaternion.copy(t);
  }
  /**
   * Rotates the 3D object along an axis in local space.
   *
   * @param {Vector3} axis - The (normalized) axis vector.
   * @param {number} angle - The angle in radians.
   * @return {Object3D} A reference to this instance.
   */
  rotateOnAxis(t, e) {
    return Yi.setFromAxisAngle(t, e), this.quaternion.multiply(Yi), this;
  }
  /**
   * Rotates the 3D object along an axis in world space.
   *
   * @param {Vector3} axis - The (normalized) axis vector.
   * @param {number} angle - The angle in radians.
   * @return {Object3D} A reference to this instance.
   */
  rotateOnWorldAxis(t, e) {
    return Yi.setFromAxisAngle(t, e), this.quaternion.premultiply(Yi), this;
  }
  /**
   * Rotates the 3D object around its X axis in local space.
   *
   * @param {number} angle - The angle in radians.
   * @return {Object3D} A reference to this instance.
   */
  rotateX(t) {
    return this.rotateOnAxis(fc, t);
  }
  /**
   * Rotates the 3D object around its Y axis in local space.
   *
   * @param {number} angle - The angle in radians.
   * @return {Object3D} A reference to this instance.
   */
  rotateY(t) {
    return this.rotateOnAxis(dc, t);
  }
  /**
   * Rotates the 3D object around its Z axis in local space.
   *
   * @param {number} angle - The angle in radians.
   * @return {Object3D} A reference to this instance.
   */
  rotateZ(t) {
    return this.rotateOnAxis(pc, t);
  }
  /**
   * Translate the 3D object by a distance along the given axis in local space.
   *
   * @param {Vector3} axis - The (normalized) axis vector.
   * @param {number} distance - The distance in world units.
   * @return {Object3D} A reference to this instance.
   */
  translateOnAxis(t, e) {
    return hc.copy(t).applyQuaternion(this.quaternion), this.position.add(hc.multiplyScalar(e)), this;
  }
  /**
   * Translate the 3D object by a distance along its X-axis in local space.
   *
   * @param {number} distance - The distance in world units.
   * @return {Object3D} A reference to this instance.
   */
  translateX(t) {
    return this.translateOnAxis(fc, t);
  }
  /**
   * Translate the 3D object by a distance along its Y-axis in local space.
   *
   * @param {number} distance - The distance in world units.
   * @return {Object3D} A reference to this instance.
   */
  translateY(t) {
    return this.translateOnAxis(dc, t);
  }
  /**
   * Translate the 3D object by a distance along its Z-axis in local space.
   *
   * @param {number} distance - The distance in world units.
   * @return {Object3D} A reference to this instance.
   */
  translateZ(t) {
    return this.translateOnAxis(pc, t);
  }
  /**
   * Converts the given vector from this 3D object's local space to world space.
   *
   * @param {Vector3} vector - The vector to convert.
   * @return {Vector3} The converted vector.
   */
  localToWorld(t) {
    return this.updateWorldMatrix(!0, !1), t.applyMatrix4(this.matrixWorld);
  }
  /**
   * Converts the given vector from this 3D object's word space to local space.
   *
   * @param {Vector3} vector - The vector to convert.
   * @return {Vector3} The converted vector.
   */
  worldToLocal(t) {
    return this.updateWorldMatrix(!0, !1), t.applyMatrix4(Ln.copy(this.matrixWorld).invert());
  }
  /**
   * Rotates the object to face a point in world space.
   *
   * This method does not support objects having non-uniformly-scaled parent(s).
   *
   * @param {number|Vector3} x - The x coordinate in world space. Alternatively, a vector representing a position in world space
   * @param {number} [y] - The y coordinate in world space.
   * @param {number} [z] - The z coordinate in world space.
   */
  lookAt(t, e, n) {
    t.isVector3 ? ds.copy(t) : ds.set(t, e, n);
    const r = this.parent;
    this.updateWorldMatrix(!0, !1), Rr.setFromMatrixPosition(this.matrixWorld), this.isCamera || this.isLight ? Ln.lookAt(Rr, ds, this.up) : Ln.lookAt(ds, Rr, this.up), this.quaternion.setFromRotationMatrix(Ln), r && (Ln.extractRotation(r.matrixWorld), Yi.setFromRotationMatrix(Ln), this.quaternion.premultiply(Yi.invert()));
  }
  /**
   * Adds the given 3D object as a child to this 3D object. An arbitrary number of
   * objects may be added. Any current parent on an object passed in here will be
   * removed, since an object can have at most one parent.
   *
   * @fires Object3D#added
   * @fires Object3D#childadded
   * @param {Object3D} object - The 3D object to add.
   * @return {Object3D} A reference to this instance.
   */
  add(t) {
    if (arguments.length > 1) {
      for (let e = 0; e < arguments.length; e++)
        this.add(arguments[e]);
      return this;
    }
    return t === this ? (console.error("THREE.Object3D.add: object can't be added as a child of itself.", t), this) : (t && t.isObject3D ? (t.removeFromParent(), t.parent = this, this.children.push(t), t.dispatchEvent(mc), $i.child = t, this.dispatchEvent($i), $i.child = null) : console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.", t), this);
  }
  /**
   * Removes the given 3D object as child from this 3D object.
   * An arbitrary number of objects may be removed.
   *
   * @fires Object3D#removed
   * @fires Object3D#childremoved
   * @param {Object3D} object - The 3D object to remove.
   * @return {Object3D} A reference to this instance.
   */
  remove(t) {
    if (arguments.length > 1) {
      for (let n = 0; n < arguments.length; n++)
        this.remove(arguments[n]);
      return this;
    }
    const e = this.children.indexOf(t);
    return e !== -1 && (t.parent = null, this.children.splice(e, 1), t.dispatchEvent(_h), fa.child = t, this.dispatchEvent(fa), fa.child = null), this;
  }
  /**
   * Removes this 3D object from its current parent.
   *
   * @fires Object3D#removed
   * @fires Object3D#childremoved
   * @return {Object3D} A reference to this instance.
   */
  removeFromParent() {
    const t = this.parent;
    return t !== null && t.remove(this), this;
  }
  /**
   * Removes all child objects.
   *
   * @fires Object3D#removed
   * @fires Object3D#childremoved
   * @return {Object3D} A reference to this instance.
   */
  clear() {
    return this.remove(...this.children);
  }
  /**
   * Adds the given 3D object as a child of this 3D object, while maintaining the object's world
   * transform. This method does not support scene graphs having non-uniformly-scaled nodes(s).
   *
   * @fires Object3D#added
   * @fires Object3D#childadded
   * @param {Object3D} object - The 3D object to attach.
   * @return {Object3D} A reference to this instance.
   */
  attach(t) {
    return this.updateWorldMatrix(!0, !1), Ln.copy(this.matrixWorld).invert(), t.parent !== null && (t.parent.updateWorldMatrix(!0, !1), Ln.multiply(t.parent.matrixWorld)), t.applyMatrix4(Ln), t.removeFromParent(), t.parent = this, this.children.push(t), t.updateWorldMatrix(!1, !0), t.dispatchEvent(mc), $i.child = t, this.dispatchEvent($i), $i.child = null, this;
  }
  /**
   * Searches through the 3D object and its children, starting with the 3D object
   * itself, and returns the first with a matching ID.
   *
   * @param {number} id - The id.
   * @return {Object3D|undefined} The found 3D object. Returns `undefined` if no 3D object has been found.
   */
  getObjectById(t) {
    return this.getObjectByProperty("id", t);
  }
  /**
   * Searches through the 3D object and its children, starting with the 3D object
   * itself, and returns the first with a matching name.
   *
   * @param {string} name - The name.
   * @return {Object3D|undefined} The found 3D object. Returns `undefined` if no 3D object has been found.
   */
  getObjectByName(t) {
    return this.getObjectByProperty("name", t);
  }
  /**
   * Searches through the 3D object and its children, starting with the 3D object
   * itself, and returns the first with a matching property value.
   *
   * @param {string} name - The name of the property.
   * @param {any} value - The value.
   * @return {Object3D|undefined} The found 3D object. Returns `undefined` if no 3D object has been found.
   */
  getObjectByProperty(t, e) {
    if (this[t] === e) return this;
    for (let n = 0, r = this.children.length; n < r; n++) {
      const a = this.children[n].getObjectByProperty(t, e);
      if (a !== void 0)
        return a;
    }
  }
  /**
   * Searches through the 3D object and its children, starting with the 3D object
   * itself, and returns all 3D objects with a matching property value.
   *
   * @param {string} name - The name of the property.
   * @param {any} value - The value.
   * @param {Array<Object3D>} result - The method stores the result in this array.
   * @return {Array<Object3D>} The found 3D objects.
   */
  getObjectsByProperty(t, e, n = []) {
    this[t] === e && n.push(this);
    const r = this.children;
    for (let s = 0, a = r.length; s < a; s++)
      r[s].getObjectsByProperty(t, e, n);
    return n;
  }
  /**
   * Returns a vector representing the position of the 3D object in world space.
   *
   * @param {Vector3} target - The target vector the result is stored to.
   * @return {Vector3} The 3D object's position in world space.
   */
  getWorldPosition(t) {
    return this.updateWorldMatrix(!0, !1), t.setFromMatrixPosition(this.matrixWorld);
  }
  /**
   * Returns a Quaternion representing the position of the 3D object in world space.
   *
   * @param {Quaternion} target - The target Quaternion the result is stored to.
   * @return {Quaternion} The 3D object's rotation in world space.
   */
  getWorldQuaternion(t) {
    return this.updateWorldMatrix(!0, !1), this.matrixWorld.decompose(Rr, t, mh), t;
  }
  /**
   * Returns a vector representing the scale of the 3D object in world space.
   *
   * @param {Vector3} target - The target vector the result is stored to.
   * @return {Vector3} The 3D object's scale in world space.
   */
  getWorldScale(t) {
    return this.updateWorldMatrix(!0, !1), this.matrixWorld.decompose(Rr, gh, t), t;
  }
  /**
   * Returns a vector representing the ("look") direction of the 3D object in world space.
   *
   * @param {Vector3} target - The target vector the result is stored to.
   * @return {Vector3} The 3D object's direction in world space.
   */
  getWorldDirection(t) {
    this.updateWorldMatrix(!0, !1);
    const e = this.matrixWorld.elements;
    return t.set(e[8], e[9], e[10]).normalize();
  }
  /**
   * Abstract method to get intersections between a casted ray and this
   * 3D object. Renderable 3D objects such as {@link Mesh}, {@link Line} or {@link Points}
   * implement this method in order to use raycasting.
   *
   * @abstract
   * @param {Raycaster} raycaster - The raycaster.
   * @param {Array<Object>} intersects - An array holding the result of the method.
   */
  raycast() {
  }
  /**
   * Executes the callback on this 3D object and all descendants.
   *
   * Note: Modifying the scene graph inside the callback is discouraged.
   *
   * @param {Function} callback - A callback function that allows to process the current 3D object.
   */
  traverse(t) {
    t(this);
    const e = this.children;
    for (let n = 0, r = e.length; n < r; n++)
      e[n].traverse(t);
  }
  /**
   * Like {@link Object3D#traverse}, but the callback will only be executed for visible 3D objects.
   * Descendants of invisible 3D objects are not traversed.
   *
   * Note: Modifying the scene graph inside the callback is discouraged.
   *
   * @param {Function} callback - A callback function that allows to process the current 3D object.
   */
  traverseVisible(t) {
    if (this.visible === !1) return;
    t(this);
    const e = this.children;
    for (let n = 0, r = e.length; n < r; n++)
      e[n].traverseVisible(t);
  }
  /**
   * Like {@link Object3D#traverse}, but the callback will only be executed for all ancestors.
   *
   * Note: Modifying the scene graph inside the callback is discouraged.
   *
   * @param {Function} callback - A callback function that allows to process the current 3D object.
   */
  traverseAncestors(t) {
    const e = this.parent;
    e !== null && (t(e), e.traverseAncestors(t));
  }
  /**
   * Updates the transformation matrix in local space by computing it from the current
   * position, rotation and scale values.
   */
  updateMatrix() {
    this.matrix.compose(this.position, this.quaternion, this.scale), this.matrixWorldNeedsUpdate = !0;
  }
  /**
   * Updates the transformation matrix in world space of this 3D objects and its descendants.
   *
   * To ensure correct results, this method also recomputes the 3D object's transformation matrix in
   * local space. The computation of the local and world matrix can be controlled with the
   * {@link Object3D#matrixAutoUpdate} and {@link Object3D#matrixWorldAutoUpdate} flags which are both
   * `true` by default.  Set these flags to `false` if you need more control over the update matrix process.
   *
   * @param {boolean} [force=false] - When set to `true`, a recomputation of world matrices is forced even
   * when {@link Object3D#matrixWorldAutoUpdate} is set to `false`.
   */
  updateMatrixWorld(t) {
    this.matrixAutoUpdate && this.updateMatrix(), (this.matrixWorldNeedsUpdate || t) && (this.matrixWorldAutoUpdate === !0 && (this.parent === null ? this.matrixWorld.copy(this.matrix) : this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)), this.matrixWorldNeedsUpdate = !1, t = !0);
    const e = this.children;
    for (let n = 0, r = e.length; n < r; n++)
      e[n].updateMatrixWorld(t);
  }
  /**
   * An alternative version of {@link Object3D#updateMatrixWorld} with more control over the
   * update of ancestor and descendant nodes.
   *
   * @param {boolean} [updateParents=false] Whether ancestor nodes should be updated or not.
   * @param {boolean} [updateChildren=false] Whether descendant nodes should be updated or not.
   */
  updateWorldMatrix(t, e) {
    const n = this.parent;
    if (t === !0 && n !== null && n.updateWorldMatrix(!0, !1), this.matrixAutoUpdate && this.updateMatrix(), this.matrixWorldAutoUpdate === !0 && (this.parent === null ? this.matrixWorld.copy(this.matrix) : this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)), e === !0) {
      const r = this.children;
      for (let s = 0, a = r.length; s < a; s++)
        r[s].updateWorldMatrix(!1, !0);
    }
  }
  /**
   * Serializes the 3D object into JSON.
   *
   * @param {?(Object|string)} meta - An optional value holding meta information about the serialization.
   * @return {Object} A JSON object representing the serialized 3D object.
   * @see {@link ObjectLoader#parse}
   */
  toJSON(t) {
    const e = t === void 0 || typeof t == "string", n = {};
    e && (t = {
      geometries: {},
      materials: {},
      textures: {},
      images: {},
      shapes: {},
      skeletons: {},
      animations: {},
      nodes: {}
    }, n.metadata = {
      version: 4.7,
      type: "Object",
      generator: "Object3D.toJSON"
    });
    const r = {};
    r.uuid = this.uuid, r.type = this.type, this.name !== "" && (r.name = this.name), this.castShadow === !0 && (r.castShadow = !0), this.receiveShadow === !0 && (r.receiveShadow = !0), this.visible === !1 && (r.visible = !1), this.frustumCulled === !1 && (r.frustumCulled = !1), this.renderOrder !== 0 && (r.renderOrder = this.renderOrder), Object.keys(this.userData).length > 0 && (r.userData = this.userData), r.layers = this.layers.mask, r.matrix = this.matrix.toArray(), r.up = this.up.toArray(), this.matrixAutoUpdate === !1 && (r.matrixAutoUpdate = !1), this.isInstancedMesh && (r.type = "InstancedMesh", r.count = this.count, r.instanceMatrix = this.instanceMatrix.toJSON(), this.instanceColor !== null && (r.instanceColor = this.instanceColor.toJSON())), this.isBatchedMesh && (r.type = "BatchedMesh", r.perObjectFrustumCulled = this.perObjectFrustumCulled, r.sortObjects = this.sortObjects, r.drawRanges = this._drawRanges, r.reservedRanges = this._reservedRanges, r.geometryInfo = this._geometryInfo.map((o) => ({
      ...o,
      boundingBox: o.boundingBox ? o.boundingBox.toJSON() : void 0,
      boundingSphere: o.boundingSphere ? o.boundingSphere.toJSON() : void 0
    })), r.instanceInfo = this._instanceInfo.map((o) => ({ ...o })), r.availableInstanceIds = this._availableInstanceIds.slice(), r.availableGeometryIds = this._availableGeometryIds.slice(), r.nextIndexStart = this._nextIndexStart, r.nextVertexStart = this._nextVertexStart, r.geometryCount = this._geometryCount, r.maxInstanceCount = this._maxInstanceCount, r.maxVertexCount = this._maxVertexCount, r.maxIndexCount = this._maxIndexCount, r.geometryInitialized = this._geometryInitialized, r.matricesTexture = this._matricesTexture.toJSON(t), r.indirectTexture = this._indirectTexture.toJSON(t), this._colorsTexture !== null && (r.colorsTexture = this._colorsTexture.toJSON(t)), this.boundingSphere !== null && (r.boundingSphere = this.boundingSphere.toJSON()), this.boundingBox !== null && (r.boundingBox = this.boundingBox.toJSON()));
    function s(o, c) {
      return o[c.uuid] === void 0 && (o[c.uuid] = c.toJSON(t)), c.uuid;
    }
    if (this.isScene)
      this.background && (this.background.isColor ? r.background = this.background.toJSON() : this.background.isTexture && (r.background = this.background.toJSON(t).uuid)), this.environment && this.environment.isTexture && this.environment.isRenderTargetTexture !== !0 && (r.environment = this.environment.toJSON(t).uuid);
    else if (this.isMesh || this.isLine || this.isPoints) {
      r.geometry = s(t.geometries, this.geometry);
      const o = this.geometry.parameters;
      if (o !== void 0 && o.shapes !== void 0) {
        const c = o.shapes;
        if (Array.isArray(c))
          for (let l = 0, u = c.length; l < u; l++) {
            const f = c[l];
            s(t.shapes, f);
          }
        else
          s(t.shapes, c);
      }
    }
    if (this.isSkinnedMesh && (r.bindMode = this.bindMode, r.bindMatrix = this.bindMatrix.toArray(), this.skeleton !== void 0 && (s(t.skeletons, this.skeleton), r.skeleton = this.skeleton.uuid)), this.material !== void 0)
      if (Array.isArray(this.material)) {
        const o = [];
        for (let c = 0, l = this.material.length; c < l; c++)
          o.push(s(t.materials, this.material[c]));
        r.material = o;
      } else
        r.material = s(t.materials, this.material);
    if (this.children.length > 0) {
      r.children = [];
      for (let o = 0; o < this.children.length; o++)
        r.children.push(this.children[o].toJSON(t).object);
    }
    if (this.animations.length > 0) {
      r.animations = [];
      for (let o = 0; o < this.animations.length; o++) {
        const c = this.animations[o];
        r.animations.push(s(t.animations, c));
      }
    }
    if (e) {
      const o = a(t.geometries), c = a(t.materials), l = a(t.textures), u = a(t.images), f = a(t.shapes), d = a(t.skeletons), p = a(t.animations), _ = a(t.nodes);
      o.length > 0 && (n.geometries = o), c.length > 0 && (n.materials = c), l.length > 0 && (n.textures = l), u.length > 0 && (n.images = u), f.length > 0 && (n.shapes = f), d.length > 0 && (n.skeletons = d), p.length > 0 && (n.animations = p), _.length > 0 && (n.nodes = _);
    }
    return n.object = r, n;
    function a(o) {
      const c = [];
      for (const l in o) {
        const u = o[l];
        delete u.metadata, c.push(u);
      }
      return c;
    }
  }
  /**
   * Returns a new 3D object with copied values from this instance.
   *
   * @param {boolean} [recursive=true] - When set to `true`, descendants of the 3D object are also cloned.
   * @return {Object3D} A clone of this instance.
   */
  clone(t) {
    return new this.constructor().copy(this, t);
  }
  /**
   * Copies the values of the given 3D object to this instance.
   *
   * @param {Object3D} source - The 3D object to copy.
   * @param {boolean} [recursive=true] - When set to `true`, descendants of the 3D object are cloned.
   * @return {Object3D} A reference to this instance.
   */
  copy(t, e = !0) {
    if (this.name = t.name, this.up.copy(t.up), this.position.copy(t.position), this.rotation.order = t.rotation.order, this.quaternion.copy(t.quaternion), this.scale.copy(t.scale), this.matrix.copy(t.matrix), this.matrixWorld.copy(t.matrixWorld), this.matrixAutoUpdate = t.matrixAutoUpdate, this.matrixWorldAutoUpdate = t.matrixWorldAutoUpdate, this.matrixWorldNeedsUpdate = t.matrixWorldNeedsUpdate, this.layers.mask = t.layers.mask, this.visible = t.visible, this.castShadow = t.castShadow, this.receiveShadow = t.receiveShadow, this.frustumCulled = t.frustumCulled, this.renderOrder = t.renderOrder, this.animations = t.animations.slice(), this.userData = JSON.parse(JSON.stringify(t.userData)), e === !0)
      for (let n = 0; n < t.children.length; n++) {
        const r = t.children[n];
        this.add(r.clone());
      }
    return this;
  }
}
We.DEFAULT_UP = /* @__PURE__ */ new W(0, 1, 0);
We.DEFAULT_MATRIX_AUTO_UPDATE = !0;
We.DEFAULT_MATRIX_WORLD_AUTO_UPDATE = !0;
const un = /* @__PURE__ */ new W(), Dn = /* @__PURE__ */ new W(), da = /* @__PURE__ */ new W(), In = /* @__PURE__ */ new W(), Ki = /* @__PURE__ */ new W(), Zi = /* @__PURE__ */ new W(), gc = /* @__PURE__ */ new W(), pa = /* @__PURE__ */ new W(), ma = /* @__PURE__ */ new W(), ga = /* @__PURE__ */ new W(), _a = /* @__PURE__ */ new xe(), va = /* @__PURE__ */ new xe(), xa = /* @__PURE__ */ new xe();
class gn {
  /**
   * Constructs a new triangle.
   *
   * @param {Vector3} [a=(0,0,0)] - The first corner of the triangle.
   * @param {Vector3} [b=(0,0,0)] - The second corner of the triangle.
   * @param {Vector3} [c=(0,0,0)] - The third corner of the triangle.
   */
  constructor(t = new W(), e = new W(), n = new W()) {
    this.a = t, this.b = e, this.c = n;
  }
  /**
   * Computes the normal vector of a triangle.
   *
   * @param {Vector3} a - The first corner of the triangle.
   * @param {Vector3} b - The second corner of the triangle.
   * @param {Vector3} c - The third corner of the triangle.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} The triangle's normal.
   */
  static getNormal(t, e, n, r) {
    r.subVectors(n, e), un.subVectors(t, e), r.cross(un);
    const s = r.lengthSq();
    return s > 0 ? r.multiplyScalar(1 / Math.sqrt(s)) : r.set(0, 0, 0);
  }
  /**
   * Computes a barycentric coordinates from the given vector.
   * Returns `null` if the triangle is degenerate.
   *
   * @param {Vector3} point - A point in 3D space.
   * @param {Vector3} a - The first corner of the triangle.
   * @param {Vector3} b - The second corner of the triangle.
   * @param {Vector3} c - The third corner of the triangle.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {?Vector3} The barycentric coordinates for the given point
   */
  static getBarycoord(t, e, n, r, s) {
    un.subVectors(r, e), Dn.subVectors(n, e), da.subVectors(t, e);
    const a = un.dot(un), o = un.dot(Dn), c = un.dot(da), l = Dn.dot(Dn), u = Dn.dot(da), f = a * l - o * o;
    if (f === 0)
      return s.set(0, 0, 0), null;
    const d = 1 / f, p = (l * c - o * u) * d, _ = (a * u - o * c) * d;
    return s.set(1 - p - _, _, p);
  }
  /**
   * Returns `true` if the given point, when projected onto the plane of the
   * triangle, lies within the triangle.
   *
   * @param {Vector3} point - The point in 3D space to test.
   * @param {Vector3} a - The first corner of the triangle.
   * @param {Vector3} b - The second corner of the triangle.
   * @param {Vector3} c - The third corner of the triangle.
   * @return {boolean} Whether the given point, when projected onto the plane of the
   * triangle, lies within the triangle or not.
   */
  static containsPoint(t, e, n, r) {
    return this.getBarycoord(t, e, n, r, In) === null ? !1 : In.x >= 0 && In.y >= 0 && In.x + In.y <= 1;
  }
  /**
   * Computes the value barycentrically interpolated for the given point on the
   * triangle. Returns `null` if the triangle is degenerate.
   *
   * @param {Vector3} point - Position of interpolated point.
   * @param {Vector3} p1 - The first corner of the triangle.
   * @param {Vector3} p2 - The second corner of the triangle.
   * @param {Vector3} p3 - The third corner of the triangle.
   * @param {Vector3} v1 - Value to interpolate of first vertex.
   * @param {Vector3} v2 - Value to interpolate of second vertex.
   * @param {Vector3} v3 - Value to interpolate of third vertex.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {?Vector3} The interpolated value.
   */
  static getInterpolation(t, e, n, r, s, a, o, c) {
    return this.getBarycoord(t, e, n, r, In) === null ? (c.x = 0, c.y = 0, "z" in c && (c.z = 0), "w" in c && (c.w = 0), null) : (c.setScalar(0), c.addScaledVector(s, In.x), c.addScaledVector(a, In.y), c.addScaledVector(o, In.z), c);
  }
  /**
   * Computes the value barycentrically interpolated for the given attribute and indices.
   *
   * @param {BufferAttribute} attr - The attribute to interpolate.
   * @param {number} i1 - Index of first vertex.
   * @param {number} i2 - Index of second vertex.
   * @param {number} i3 - Index of third vertex.
   * @param {Vector3} barycoord - The barycoordinate value to use to interpolate.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} The interpolated attribute value.
   */
  static getInterpolatedAttribute(t, e, n, r, s, a) {
    return _a.setScalar(0), va.setScalar(0), xa.setScalar(0), _a.fromBufferAttribute(t, e), va.fromBufferAttribute(t, n), xa.fromBufferAttribute(t, r), a.setScalar(0), a.addScaledVector(_a, s.x), a.addScaledVector(va, s.y), a.addScaledVector(xa, s.z), a;
  }
  /**
   * Returns `true` if the triangle is oriented towards the given direction.
   *
   * @param {Vector3} a - The first corner of the triangle.
   * @param {Vector3} b - The second corner of the triangle.
   * @param {Vector3} c - The third corner of the triangle.
   * @param {Vector3} direction - The (normalized) direction vector.
   * @return {boolean} Whether the triangle is oriented towards the given direction or not.
   */
  static isFrontFacing(t, e, n, r) {
    return un.subVectors(n, e), Dn.subVectors(t, e), un.cross(Dn).dot(r) < 0;
  }
  /**
   * Sets the triangle's vertices by copying the given values.
   *
   * @param {Vector3} a - The first corner of the triangle.
   * @param {Vector3} b - The second corner of the triangle.
   * @param {Vector3} c - The third corner of the triangle.
   * @return {Triangle} A reference to this triangle.
   */
  set(t, e, n) {
    return this.a.copy(t), this.b.copy(e), this.c.copy(n), this;
  }
  /**
   * Sets the triangle's vertices by copying the given array values.
   *
   * @param {Array<Vector3>} points - An array with 3D points.
   * @param {number} i0 - The array index representing the first corner of the triangle.
   * @param {number} i1 - The array index representing the second corner of the triangle.
   * @param {number} i2 - The array index representing the third corner of the triangle.
   * @return {Triangle} A reference to this triangle.
   */
  setFromPointsAndIndices(t, e, n, r) {
    return this.a.copy(t[e]), this.b.copy(t[n]), this.c.copy(t[r]), this;
  }
  /**
   * Sets the triangle's vertices by copying the given attribute values.
   *
   * @param {BufferAttribute} attribute - A buffer attribute with 3D points data.
   * @param {number} i0 - The attribute index representing the first corner of the triangle.
   * @param {number} i1 - The attribute index representing the second corner of the triangle.
   * @param {number} i2 - The attribute index representing the third corner of the triangle.
   * @return {Triangle} A reference to this triangle.
   */
  setFromAttributeAndIndices(t, e, n, r) {
    return this.a.fromBufferAttribute(t, e), this.b.fromBufferAttribute(t, n), this.c.fromBufferAttribute(t, r), this;
  }
  /**
   * Returns a new triangle with copied values from this instance.
   *
   * @return {Triangle} A clone of this instance.
   */
  clone() {
    return new this.constructor().copy(this);
  }
  /**
   * Copies the values of the given triangle to this instance.
   *
   * @param {Triangle} triangle - The triangle to copy.
   * @return {Triangle} A reference to this triangle.
   */
  copy(t) {
    return this.a.copy(t.a), this.b.copy(t.b), this.c.copy(t.c), this;
  }
  /**
   * Computes the area of the triangle.
   *
   * @return {number} The triangle's area.
   */
  getArea() {
    return un.subVectors(this.c, this.b), Dn.subVectors(this.a, this.b), un.cross(Dn).length() * 0.5;
  }
  /**
   * Computes the midpoint of the triangle.
   *
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} The triangle's midpoint.
   */
  getMidpoint(t) {
    return t.addVectors(this.a, this.b).add(this.c).multiplyScalar(1 / 3);
  }
  /**
   * Computes the normal of the triangle.
   *
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} The triangle's normal.
   */
  getNormal(t) {
    return gn.getNormal(this.a, this.b, this.c, t);
  }
  /**
   * Computes a plane the triangle lies within.
   *
   * @param {Plane} target - The target vector that is used to store the method's result.
   * @return {Plane} The plane the triangle lies within.
   */
  getPlane(t) {
    return t.setFromCoplanarPoints(this.a, this.b, this.c);
  }
  /**
   * Computes a barycentric coordinates from the given vector.
   * Returns `null` if the triangle is degenerate.
   *
   * @param {Vector3} point - A point in 3D space.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {?Vector3} The barycentric coordinates for the given point
   */
  getBarycoord(t, e) {
    return gn.getBarycoord(t, this.a, this.b, this.c, e);
  }
  /**
   * Computes the value barycentrically interpolated for the given point on the
   * triangle. Returns `null` if the triangle is degenerate.
   *
   * @param {Vector3} point - Position of interpolated point.
   * @param {Vector3} v1 - Value to interpolate of first vertex.
   * @param {Vector3} v2 - Value to interpolate of second vertex.
   * @param {Vector3} v3 - Value to interpolate of third vertex.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {?Vector3} The interpolated value.
   */
  getInterpolation(t, e, n, r, s) {
    return gn.getInterpolation(t, this.a, this.b, this.c, e, n, r, s);
  }
  /**
   * Returns `true` if the given point, when projected onto the plane of the
   * triangle, lies within the triangle.
   *
   * @param {Vector3} point - The point in 3D space to test.
   * @return {boolean} Whether the given point, when projected onto the plane of the
   * triangle, lies within the triangle or not.
   */
  containsPoint(t) {
    return gn.containsPoint(t, this.a, this.b, this.c);
  }
  /**
   * Returns `true` if the triangle is oriented towards the given direction.
   *
   * @param {Vector3} direction - The (normalized) direction vector.
   * @return {boolean} Whether the triangle is oriented towards the given direction or not.
   */
  isFrontFacing(t) {
    return gn.isFrontFacing(this.a, this.b, this.c, t);
  }
  /**
   * Returns `true` if this triangle intersects with the given box.
   *
   * @param {Box3} box - The box to intersect.
   * @return {boolean} Whether this triangle intersects with the given box or not.
   */
  intersectsBox(t) {
    return t.intersectsTriangle(this);
  }
  /**
   * Returns the closest point on the triangle to the given point.
   *
   * @param {Vector3} p - The point to compute the closest point for.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} The closest point on the triangle.
   */
  closestPointToPoint(t, e) {
    const n = this.a, r = this.b, s = this.c;
    let a, o;
    Ki.subVectors(r, n), Zi.subVectors(s, n), pa.subVectors(t, n);
    const c = Ki.dot(pa), l = Zi.dot(pa);
    if (c <= 0 && l <= 0)
      return e.copy(n);
    ma.subVectors(t, r);
    const u = Ki.dot(ma), f = Zi.dot(ma);
    if (u >= 0 && f <= u)
      return e.copy(r);
    const d = c * f - u * l;
    if (d <= 0 && c >= 0 && u <= 0)
      return a = c / (c - u), e.copy(n).addScaledVector(Ki, a);
    ga.subVectors(t, s);
    const p = Ki.dot(ga), _ = Zi.dot(ga);
    if (_ >= 0 && p <= _)
      return e.copy(s);
    const y = p * l - c * _;
    if (y <= 0 && l >= 0 && _ <= 0)
      return o = l / (l - _), e.copy(n).addScaledVector(Zi, o);
    const g = u * _ - p * f;
    if (g <= 0 && f - u >= 0 && p - _ >= 0)
      return gc.subVectors(s, r), o = (f - u) / (f - u + (p - _)), e.copy(r).addScaledVector(gc, o);
    const m = 1 / (g + y + d);
    return a = y * m, o = d * m, e.copy(n).addScaledVector(Ki, a).addScaledVector(Zi, o);
  }
  /**
   * Returns `true` if this triangle is equal with the given one.
   *
   * @param {Triangle} triangle - The triangle to test for equality.
   * @return {boolean} Whether this triangle is equal with the given one.
   */
  equals(t) {
    return t.a.equals(this.a) && t.b.equals(this.b) && t.c.equals(this.c);
  }
}
const Sl = {
  aliceblue: 15792383,
  antiquewhite: 16444375,
  aqua: 65535,
  aquamarine: 8388564,
  azure: 15794175,
  beige: 16119260,
  bisque: 16770244,
  black: 0,
  blanchedalmond: 16772045,
  blue: 255,
  blueviolet: 9055202,
  brown: 10824234,
  burlywood: 14596231,
  cadetblue: 6266528,
  chartreuse: 8388352,
  chocolate: 13789470,
  coral: 16744272,
  cornflowerblue: 6591981,
  cornsilk: 16775388,
  crimson: 14423100,
  cyan: 65535,
  darkblue: 139,
  darkcyan: 35723,
  darkgoldenrod: 12092939,
  darkgray: 11119017,
  darkgreen: 25600,
  darkgrey: 11119017,
  darkkhaki: 12433259,
  darkmagenta: 9109643,
  darkolivegreen: 5597999,
  darkorange: 16747520,
  darkorchid: 10040012,
  darkred: 9109504,
  darksalmon: 15308410,
  darkseagreen: 9419919,
  darkslateblue: 4734347,
  darkslategray: 3100495,
  darkslategrey: 3100495,
  darkturquoise: 52945,
  darkviolet: 9699539,
  deeppink: 16716947,
  deepskyblue: 49151,
  dimgray: 6908265,
  dimgrey: 6908265,
  dodgerblue: 2003199,
  firebrick: 11674146,
  floralwhite: 16775920,
  forestgreen: 2263842,
  fuchsia: 16711935,
  gainsboro: 14474460,
  ghostwhite: 16316671,
  gold: 16766720,
  goldenrod: 14329120,
  gray: 8421504,
  green: 32768,
  greenyellow: 11403055,
  grey: 8421504,
  honeydew: 15794160,
  hotpink: 16738740,
  indianred: 13458524,
  indigo: 4915330,
  ivory: 16777200,
  khaki: 15787660,
  lavender: 15132410,
  lavenderblush: 16773365,
  lawngreen: 8190976,
  lemonchiffon: 16775885,
  lightblue: 11393254,
  lightcoral: 15761536,
  lightcyan: 14745599,
  lightgoldenrodyellow: 16448210,
  lightgray: 13882323,
  lightgreen: 9498256,
  lightgrey: 13882323,
  lightpink: 16758465,
  lightsalmon: 16752762,
  lightseagreen: 2142890,
  lightskyblue: 8900346,
  lightslategray: 7833753,
  lightslategrey: 7833753,
  lightsteelblue: 11584734,
  lightyellow: 16777184,
  lime: 65280,
  limegreen: 3329330,
  linen: 16445670,
  magenta: 16711935,
  maroon: 8388608,
  mediumaquamarine: 6737322,
  mediumblue: 205,
  mediumorchid: 12211667,
  mediumpurple: 9662683,
  mediumseagreen: 3978097,
  mediumslateblue: 8087790,
  mediumspringgreen: 64154,
  mediumturquoise: 4772300,
  mediumvioletred: 13047173,
  midnightblue: 1644912,
  mintcream: 16121850,
  mistyrose: 16770273,
  moccasin: 16770229,
  navajowhite: 16768685,
  navy: 128,
  oldlace: 16643558,
  olive: 8421376,
  olivedrab: 7048739,
  orange: 16753920,
  orangered: 16729344,
  orchid: 14315734,
  palegoldenrod: 15657130,
  palegreen: 10025880,
  paleturquoise: 11529966,
  palevioletred: 14381203,
  papayawhip: 16773077,
  peachpuff: 16767673,
  peru: 13468991,
  pink: 16761035,
  plum: 14524637,
  powderblue: 11591910,
  purple: 8388736,
  rebeccapurple: 6697881,
  red: 16711680,
  rosybrown: 12357519,
  royalblue: 4286945,
  saddlebrown: 9127187,
  salmon: 16416882,
  sandybrown: 16032864,
  seagreen: 3050327,
  seashell: 16774638,
  sienna: 10506797,
  silver: 12632256,
  skyblue: 8900331,
  slateblue: 6970061,
  slategray: 7372944,
  slategrey: 7372944,
  snow: 16775930,
  springgreen: 65407,
  steelblue: 4620980,
  tan: 13808780,
  teal: 32896,
  thistle: 14204888,
  tomato: 16737095,
  turquoise: 4251856,
  violet: 15631086,
  wheat: 16113331,
  white: 16777215,
  whitesmoke: 16119285,
  yellow: 16776960,
  yellowgreen: 10145074
}, Jn = { h: 0, s: 0, l: 0 }, ps = { h: 0, s: 0, l: 0 };
function Ma(i, t, e) {
  return e < 0 && (e += 1), e > 1 && (e -= 1), e < 1 / 6 ? i + (t - i) * 6 * e : e < 1 / 2 ? t : e < 2 / 3 ? i + (t - i) * 6 * (2 / 3 - e) : i;
}
class ee {
  /**
   * Constructs a new color.
   *
   * Note that standard method of specifying color in three.js is with a hexadecimal triplet,
   * and that method is used throughout the rest of the documentation.
   *
   * @param {(number|string|Color)} [r] - The red component of the color. If `g` and `b` are
   * not provided, it can be hexadecimal triplet, a CSS-style string or another `Color` instance.
   * @param {number} [g] - The green component.
   * @param {number} [b] - The blue component.
   */
  constructor(t, e, n) {
    return this.isColor = !0, this.r = 1, this.g = 1, this.b = 1, this.set(t, e, n);
  }
  /**
   * Sets the colors's components from the given values.
   *
   * @param {(number|string|Color)} [r] - The red component of the color. If `g` and `b` are
   * not provided, it can be hexadecimal triplet, a CSS-style string or another `Color` instance.
   * @param {number} [g] - The green component.
   * @param {number} [b] - The blue component.
   * @return {Color} A reference to this color.
   */
  set(t, e, n) {
    if (e === void 0 && n === void 0) {
      const r = t;
      r && r.isColor ? this.copy(r) : typeof r == "number" ? this.setHex(r) : typeof r == "string" && this.setStyle(r);
    } else
      this.setRGB(t, e, n);
    return this;
  }
  /**
   * Sets the colors's components to the given scalar value.
   *
   * @param {number} scalar - The scalar value.
   * @return {Color} A reference to this color.
   */
  setScalar(t) {
    return this.r = t, this.g = t, this.b = t, this;
  }
  /**
   * Sets this color from a hexadecimal value.
   *
   * @param {number} hex - The hexadecimal value.
   * @param {string} [colorSpace=SRGBColorSpace] - The color space.
   * @return {Color} A reference to this color.
   */
  setHex(t, e = ke) {
    return t = Math.floor(t), this.r = (t >> 16 & 255) / 255, this.g = (t >> 8 & 255) / 255, this.b = (t & 255) / 255, se.colorSpaceToWorking(this, e), this;
  }
  /**
   * Sets this color from RGB values.
   *
   * @param {number} r - Red channel value between `0.0` and `1.0`.
   * @param {number} g - Green channel value between `0.0` and `1.0`.
   * @param {number} b - Blue channel value between `0.0` and `1.0`.
   * @param {string} [colorSpace=ColorManagement.workingColorSpace] - The color space.
   * @return {Color} A reference to this color.
   */
  setRGB(t, e, n, r = se.workingColorSpace) {
    return this.r = t, this.g = e, this.b = n, se.colorSpaceToWorking(this, r), this;
  }
  /**
   * Sets this color from RGB values.
   *
   * @param {number} h - Hue value between `0.0` and `1.0`.
   * @param {number} s - Saturation value between `0.0` and `1.0`.
   * @param {number} l - Lightness value between `0.0` and `1.0`.
   * @param {string} [colorSpace=ColorManagement.workingColorSpace] - The color space.
   * @return {Color} A reference to this color.
   */
  setHSL(t, e, n, r = se.workingColorSpace) {
    if (t = eh(t, 1), e = Qt(e, 0, 1), n = Qt(n, 0, 1), e === 0)
      this.r = this.g = this.b = n;
    else {
      const s = n <= 0.5 ? n * (1 + e) : n + e - n * e, a = 2 * n - s;
      this.r = Ma(a, s, t + 1 / 3), this.g = Ma(a, s, t), this.b = Ma(a, s, t - 1 / 3);
    }
    return se.colorSpaceToWorking(this, r), this;
  }
  /**
   * Sets this color from a CSS-style string. For example, `rgb(250, 0,0)`,
   * `rgb(100%, 0%, 0%)`, `hsl(0, 100%, 50%)`, `#ff0000`, `#f00`, or `red` ( or
   * any [X11 color name]{@link https://en.wikipedia.org/wiki/X11_color_names#Color_name_chart} -
   * all 140 color names are supported).
   *
   * @param {string} style - Color as a CSS-style string.
   * @param {string} [colorSpace=SRGBColorSpace] - The color space.
   * @return {Color} A reference to this color.
   */
  setStyle(t, e = ke) {
    function n(s) {
      s !== void 0 && parseFloat(s) < 1 && console.warn("THREE.Color: Alpha component of " + t + " will be ignored.");
    }
    let r;
    if (r = /^(\w+)\(([^\)]*)\)/.exec(t)) {
      let s;
      const a = r[1], o = r[2];
      switch (a) {
        case "rgb":
        case "rgba":
          if (s = /^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))
            return n(s[4]), this.setRGB(
              Math.min(255, parseInt(s[1], 10)) / 255,
              Math.min(255, parseInt(s[2], 10)) / 255,
              Math.min(255, parseInt(s[3], 10)) / 255,
              e
            );
          if (s = /^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))
            return n(s[4]), this.setRGB(
              Math.min(100, parseInt(s[1], 10)) / 100,
              Math.min(100, parseInt(s[2], 10)) / 100,
              Math.min(100, parseInt(s[3], 10)) / 100,
              e
            );
          break;
        case "hsl":
        case "hsla":
          if (s = /^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))
            return n(s[4]), this.setHSL(
              parseFloat(s[1]) / 360,
              parseFloat(s[2]) / 100,
              parseFloat(s[3]) / 100,
              e
            );
          break;
        default:
          console.warn("THREE.Color: Unknown color model " + t);
      }
    } else if (r = /^\#([A-Fa-f\d]+)$/.exec(t)) {
      const s = r[1], a = s.length;
      if (a === 3)
        return this.setRGB(
          parseInt(s.charAt(0), 16) / 15,
          parseInt(s.charAt(1), 16) / 15,
          parseInt(s.charAt(2), 16) / 15,
          e
        );
      if (a === 6)
        return this.setHex(parseInt(s, 16), e);
      console.warn("THREE.Color: Invalid hex color " + t);
    } else if (t && t.length > 0)
      return this.setColorName(t, e);
    return this;
  }
  /**
   * Sets this color from a color name. Faster than {@link Color#setStyle} if
   * you don't need the other CSS-style formats.
   *
   * For convenience, the list of names is exposed in `Color.NAMES` as a hash.
   * ```js
   * Color.NAMES.aliceblue // returns 0xF0F8FF
   * ```
   *
   * @param {string} style - The color name.
   * @param {string} [colorSpace=SRGBColorSpace] - The color space.
   * @return {Color} A reference to this color.
   */
  setColorName(t, e = ke) {
    const n = Sl[t.toLowerCase()];
    return n !== void 0 ? this.setHex(n, e) : console.warn("THREE.Color: Unknown color " + t), this;
  }
  /**
   * Returns a new color with copied values from this instance.
   *
   * @return {Color} A clone of this instance.
   */
  clone() {
    return new this.constructor(this.r, this.g, this.b);
  }
  /**
   * Copies the values of the given color to this instance.
   *
   * @param {Color} color - The color to copy.
   * @return {Color} A reference to this color.
   */
  copy(t) {
    return this.r = t.r, this.g = t.g, this.b = t.b, this;
  }
  /**
   * Copies the given color into this color, and then converts this color from
   * `SRGBColorSpace` to `LinearSRGBColorSpace`.
   *
   * @param {Color} color - The color to copy/convert.
   * @return {Color} A reference to this color.
   */
  copySRGBToLinear(t) {
    return this.r = Hn(t.r), this.g = Hn(t.g), this.b = Hn(t.b), this;
  }
  /**
   * Copies the given color into this color, and then converts this color from
   * `LinearSRGBColorSpace` to `SRGBColorSpace`.
   *
   * @param {Color} color - The color to copy/convert.
   * @return {Color} A reference to this color.
   */
  copyLinearToSRGB(t) {
    return this.r = cr(t.r), this.g = cr(t.g), this.b = cr(t.b), this;
  }
  /**
   * Converts this color from `SRGBColorSpace` to `LinearSRGBColorSpace`.
   *
   * @return {Color} A reference to this color.
   */
  convertSRGBToLinear() {
    return this.copySRGBToLinear(this), this;
  }
  /**
   * Converts this color from `LinearSRGBColorSpace` to `SRGBColorSpace`.
   *
   * @return {Color} A reference to this color.
   */
  convertLinearToSRGB() {
    return this.copyLinearToSRGB(this), this;
  }
  /**
   * Returns the hexadecimal value of this color.
   *
   * @param {string} [colorSpace=SRGBColorSpace] - The color space.
   * @return {number} The hexadecimal value.
   */
  getHex(t = ke) {
    return se.workingToColorSpace(De.copy(this), t), Math.round(Qt(De.r * 255, 0, 255)) * 65536 + Math.round(Qt(De.g * 255, 0, 255)) * 256 + Math.round(Qt(De.b * 255, 0, 255));
  }
  /**
   * Returns the hexadecimal value of this color as a string (for example, 'FFFFFF').
   *
   * @param {string} [colorSpace=SRGBColorSpace] - The color space.
   * @return {string} The hexadecimal value as a string.
   */
  getHexString(t = ke) {
    return ("000000" + this.getHex(t).toString(16)).slice(-6);
  }
  /**
   * Converts the colors RGB values into the HSL format and stores them into the
   * given target object.
   *
   * @param {{h:number,s:number,l:number}} target - The target object that is used to store the method's result.
   * @param {string} [colorSpace=ColorManagement.workingColorSpace] - The color space.
   * @return {{h:number,s:number,l:number}} The HSL representation of this color.
   */
  getHSL(t, e = se.workingColorSpace) {
    se.workingToColorSpace(De.copy(this), e);
    const n = De.r, r = De.g, s = De.b, a = Math.max(n, r, s), o = Math.min(n, r, s);
    let c, l;
    const u = (o + a) / 2;
    if (o === a)
      c = 0, l = 0;
    else {
      const f = a - o;
      switch (l = u <= 0.5 ? f / (a + o) : f / (2 - a - o), a) {
        case n:
          c = (r - s) / f + (r < s ? 6 : 0);
          break;
        case r:
          c = (s - n) / f + 2;
          break;
        case s:
          c = (n - r) / f + 4;
          break;
      }
      c /= 6;
    }
    return t.h = c, t.s = l, t.l = u, t;
  }
  /**
   * Returns the RGB values of this color and stores them into the given target object.
   *
   * @param {Color} target - The target color that is used to store the method's result.
   * @param {string} [colorSpace=ColorManagement.workingColorSpace] - The color space.
   * @return {Color} The RGB representation of this color.
   */
  getRGB(t, e = se.workingColorSpace) {
    return se.workingToColorSpace(De.copy(this), e), t.r = De.r, t.g = De.g, t.b = De.b, t;
  }
  /**
   * Returns the value of this color as a CSS style string. Example: `rgb(255,0,0)`.
   *
   * @param {string} [colorSpace=SRGBColorSpace] - The color space.
   * @return {string} The CSS representation of this color.
   */
  getStyle(t = ke) {
    se.workingToColorSpace(De.copy(this), t);
    const e = De.r, n = De.g, r = De.b;
    return t !== ke ? `color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})` : `rgb(${Math.round(e * 255)},${Math.round(n * 255)},${Math.round(r * 255)})`;
  }
  /**
   * Adds the given HSL values to this color's values.
   * Internally, this converts the color's RGB values to HSL, adds HSL
   * and then converts the color back to RGB.
   *
   * @param {number} h - Hue value between `0.0` and `1.0`.
   * @param {number} s - Saturation value between `0.0` and `1.0`.
   * @param {number} l - Lightness value between `0.0` and `1.0`.
   * @return {Color} A reference to this color.
   */
  offsetHSL(t, e, n) {
    return this.getHSL(Jn), this.setHSL(Jn.h + t, Jn.s + e, Jn.l + n);
  }
  /**
   * Adds the RGB values of the given color to the RGB values of this color.
   *
   * @param {Color} color - The color to add.
   * @return {Color} A reference to this color.
   */
  add(t) {
    return this.r += t.r, this.g += t.g, this.b += t.b, this;
  }
  /**
   * Adds the RGB values of the given colors and stores the result in this instance.
   *
   * @param {Color} color1 - The first color.
   * @param {Color} color2 - The second color.
   * @return {Color} A reference to this color.
   */
  addColors(t, e) {
    return this.r = t.r + e.r, this.g = t.g + e.g, this.b = t.b + e.b, this;
  }
  /**
   * Adds the given scalar value to the RGB values of this color.
   *
   * @param {number} s - The scalar to add.
   * @return {Color} A reference to this color.
   */
  addScalar(t) {
    return this.r += t, this.g += t, this.b += t, this;
  }
  /**
   * Subtracts the RGB values of the given color from the RGB values of this color.
   *
   * @param {Color} color - The color to subtract.
   * @return {Color} A reference to this color.
   */
  sub(t) {
    return this.r = Math.max(0, this.r - t.r), this.g = Math.max(0, this.g - t.g), this.b = Math.max(0, this.b - t.b), this;
  }
  /**
   * Multiplies the RGB values of the given color with the RGB values of this color.
   *
   * @param {Color} color - The color to multiply.
   * @return {Color} A reference to this color.
   */
  multiply(t) {
    return this.r *= t.r, this.g *= t.g, this.b *= t.b, this;
  }
  /**
   * Multiplies the given scalar value with the RGB values of this color.
   *
   * @param {number} s - The scalar to multiply.
   * @return {Color} A reference to this color.
   */
  multiplyScalar(t) {
    return this.r *= t, this.g *= t, this.b *= t, this;
  }
  /**
   * Linearly interpolates this color's RGB values toward the RGB values of the
   * given color. The alpha argument can be thought of as the ratio between
   * the two colors, where `0.0` is this color and `1.0` is the first argument.
   *
   * @param {Color} color - The color to converge on.
   * @param {number} alpha - The interpolation factor in the closed interval `[0,1]`.
   * @return {Color} A reference to this color.
   */
  lerp(t, e) {
    return this.r += (t.r - this.r) * e, this.g += (t.g - this.g) * e, this.b += (t.b - this.b) * e, this;
  }
  /**
   * Linearly interpolates between the given colors and stores the result in this instance.
   * The alpha argument can be thought of as the ratio between the two colors, where `0.0`
   * is the first and `1.0` is the second color.
   *
   * @param {Color} color1 - The first color.
   * @param {Color} color2 - The second color.
   * @param {number} alpha - The interpolation factor in the closed interval `[0,1]`.
   * @return {Color} A reference to this color.
   */
  lerpColors(t, e, n) {
    return this.r = t.r + (e.r - t.r) * n, this.g = t.g + (e.g - t.g) * n, this.b = t.b + (e.b - t.b) * n, this;
  }
  /**
   * Linearly interpolates this color's HSL values toward the HSL values of the
   * given color. It differs from {@link Color#lerp} by not interpolating straight
   * from one color to the other, but instead going through all the hues in between
   * those two colors. The alpha argument can be thought of as the ratio between
   * the two colors, where 0.0 is this color and 1.0 is the first argument.
   *
   * @param {Color} color - The color to converge on.
   * @param {number} alpha - The interpolation factor in the closed interval `[0,1]`.
   * @return {Color} A reference to this color.
   */
  lerpHSL(t, e) {
    this.getHSL(Jn), t.getHSL(ps);
    const n = na(Jn.h, ps.h, e), r = na(Jn.s, ps.s, e), s = na(Jn.l, ps.l, e);
    return this.setHSL(n, r, s), this;
  }
  /**
   * Sets the color's RGB components from the given 3D vector.
   *
   * @param {Vector3} v - The vector to set.
   * @return {Color} A reference to this color.
   */
  setFromVector3(t) {
    return this.r = t.x, this.g = t.y, this.b = t.z, this;
  }
  /**
   * Transforms this color with the given 3x3 matrix.
   *
   * @param {Matrix3} m - The matrix.
   * @return {Color} A reference to this color.
   */
  applyMatrix3(t) {
    const e = this.r, n = this.g, r = this.b, s = t.elements;
    return this.r = s[0] * e + s[3] * n + s[6] * r, this.g = s[1] * e + s[4] * n + s[7] * r, this.b = s[2] * e + s[5] * n + s[8] * r, this;
  }
  /**
   * Returns `true` if this color is equal with the given one.
   *
   * @param {Color} c - The color to test for equality.
   * @return {boolean} Whether this bounding color is equal with the given one.
   */
  equals(t) {
    return t.r === this.r && t.g === this.g && t.b === this.b;
  }
  /**
   * Sets this color's RGB components from the given array.
   *
   * @param {Array<number>} array - An array holding the RGB values.
   * @param {number} [offset=0] - The offset into the array.
   * @return {Color} A reference to this color.
   */
  fromArray(t, e = 0) {
    return this.r = t[e], this.g = t[e + 1], this.b = t[e + 2], this;
  }
  /**
   * Writes the RGB components of this color to the given array. If no array is provided,
   * the method returns a new instance.
   *
   * @param {Array<number>} [array=[]] - The target array holding the color components.
   * @param {number} [offset=0] - Index of the first element in the array.
   * @return {Array<number>} The color components.
   */
  toArray(t = [], e = 0) {
    return t[e] = this.r, t[e + 1] = this.g, t[e + 2] = this.b, t;
  }
  /**
   * Sets the components of this color from the given buffer attribute.
   *
   * @param {BufferAttribute} attribute - The buffer attribute holding color data.
   * @param {number} index - The index into the attribute.
   * @return {Color} A reference to this color.
   */
  fromBufferAttribute(t, e) {
    return this.r = t.getX(e), this.g = t.getY(e), this.b = t.getZ(e), this;
  }
  /**
   * This methods defines the serialization result of this class. Returns the color
   * as a hexadecimal value.
   *
   * @return {number} The hexadecimal value.
   */
  toJSON() {
    return this.getHex();
  }
  *[Symbol.iterator]() {
    yield this.r, yield this.g, yield this.b;
  }
}
const De = /* @__PURE__ */ new ee();
ee.NAMES = Sl;
let vh = 0;
class Xs extends xr {
  /**
   * Constructs a new material.
   */
  constructor() {
    super(), this.isMaterial = !0, Object.defineProperty(this, "id", { value: vh++ }), this.uuid = ts(), this.name = "", this.type = "Material", this.blending = or, this.side = ci, this.vertexColors = !1, this.opacity = 1, this.transparent = !1, this.alphaHash = !1, this.blendSrc = Ba, this.blendDst = za, this.blendEquation = Ai, this.blendSrcAlpha = null, this.blendDstAlpha = null, this.blendEquationAlpha = null, this.blendColor = new ee(0, 0, 0), this.blendAlpha = 0, this.depthFunc = lr, this.depthTest = !0, this.depthWrite = !0, this.stencilWriteMask = 255, this.stencilFunc = nc, this.stencilRef = 0, this.stencilFuncMask = 255, this.stencilFail = Hi, this.stencilZFail = Hi, this.stencilZPass = Hi, this.stencilWrite = !1, this.clippingPlanes = null, this.clipIntersection = !1, this.clipShadows = !1, this.shadowSide = null, this.colorWrite = !0, this.precision = null, this.polygonOffset = !1, this.polygonOffsetFactor = 0, this.polygonOffsetUnits = 0, this.dithering = !1, this.alphaToCoverage = !1, this.premultipliedAlpha = !1, this.forceSinglePass = !1, this.allowOverride = !0, this.visible = !0, this.toneMapped = !0, this.userData = {}, this.version = 0, this._alphaTest = 0;
  }
  /**
   * Sets the alpha value to be used when running an alpha test. The material
   * will not be rendered if the opacity is lower than this value.
   *
   * @type {number}
   * @readonly
   * @default 0
   */
  get alphaTest() {
    return this._alphaTest;
  }
  set alphaTest(t) {
    this._alphaTest > 0 != t > 0 && this.version++, this._alphaTest = t;
  }
  /**
   * An optional callback that is executed immediately before the material is used to render a 3D object.
   *
   * This method can only be used when rendering with {@link WebGLRenderer}.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   * @param {Scene} scene - The scene.
   * @param {Camera} camera - The camera that is used to render the scene.
   * @param {BufferGeometry} geometry - The 3D object's geometry.
   * @param {Object3D} object - The 3D object.
   * @param {Object} group - The geometry group data.
   */
  onBeforeRender() {
  }
  /**
   * An optional callback that is executed immediately before the shader
   * program is compiled. This function is called with the shader source code
   * as a parameter. Useful for the modification of built-in materials.
   *
   * This method can only be used when rendering with {@link WebGLRenderer}. The
   * recommended approach when customizing materials is to use `WebGPURenderer` with the new
   * Node Material system and [TSL]{@link https://github.com/mrdoob/three.js/wiki/Three.js-Shading-Language}.
   *
   * @param {{vertexShader:string,fragmentShader:string,uniforms:Object}} shaderobject - The object holds the uniforms and the vertex and fragment shader source.
   * @param {WebGLRenderer} renderer - A reference to the renderer.
   */
  onBeforeCompile() {
  }
  /**
   * In case {@link Material#onBeforeCompile} is used, this callback can be used to identify
   * values of settings used in `onBeforeCompile()`, so three.js can reuse a cached
   * shader or recompile the shader for this material as needed.
   *
   * This method can only be used when rendering with {@link WebGLRenderer}.
   *
   * @return {string} The custom program cache key.
   */
  customProgramCacheKey() {
    return this.onBeforeCompile.toString();
  }
  /**
   * This method can be used to set default values from parameter objects.
   * It is a generic implementation so it can be used with different types
   * of materials.
   *
   * @param {Object} [values] - The material values to set.
   */
  setValues(t) {
    if (t !== void 0)
      for (const e in t) {
        const n = t[e];
        if (n === void 0) {
          console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);
          continue;
        }
        const r = this[e];
        if (r === void 0) {
          console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);
          continue;
        }
        r && r.isColor ? r.set(n) : r && r.isVector3 && n && n.isVector3 ? r.copy(n) : this[e] = n;
      }
  }
  /**
   * Serializes the material into JSON.
   *
   * @param {?(Object|string)} meta - An optional value holding meta information about the serialization.
   * @return {Object} A JSON object representing the serialized material.
   * @see {@link ObjectLoader#parse}
   */
  toJSON(t) {
    const e = t === void 0 || typeof t == "string";
    e && (t = {
      textures: {},
      images: {}
    });
    const n = {
      metadata: {
        version: 4.7,
        type: "Material",
        generator: "Material.toJSON"
      }
    };
    n.uuid = this.uuid, n.type = this.type, this.name !== "" && (n.name = this.name), this.color && this.color.isColor && (n.color = this.color.getHex()), this.roughness !== void 0 && (n.roughness = this.roughness), this.metalness !== void 0 && (n.metalness = this.metalness), this.sheen !== void 0 && (n.sheen = this.sheen), this.sheenColor && this.sheenColor.isColor && (n.sheenColor = this.sheenColor.getHex()), this.sheenRoughness !== void 0 && (n.sheenRoughness = this.sheenRoughness), this.emissive && this.emissive.isColor && (n.emissive = this.emissive.getHex()), this.emissiveIntensity !== void 0 && this.emissiveIntensity !== 1 && (n.emissiveIntensity = this.emissiveIntensity), this.specular && this.specular.isColor && (n.specular = this.specular.getHex()), this.specularIntensity !== void 0 && (n.specularIntensity = this.specularIntensity), this.specularColor && this.specularColor.isColor && (n.specularColor = this.specularColor.getHex()), this.shininess !== void 0 && (n.shininess = this.shininess), this.clearcoat !== void 0 && (n.clearcoat = this.clearcoat), this.clearcoatRoughness !== void 0 && (n.clearcoatRoughness = this.clearcoatRoughness), this.clearcoatMap && this.clearcoatMap.isTexture && (n.clearcoatMap = this.clearcoatMap.toJSON(t).uuid), this.clearcoatRoughnessMap && this.clearcoatRoughnessMap.isTexture && (n.clearcoatRoughnessMap = this.clearcoatRoughnessMap.toJSON(t).uuid), this.clearcoatNormalMap && this.clearcoatNormalMap.isTexture && (n.clearcoatNormalMap = this.clearcoatNormalMap.toJSON(t).uuid, n.clearcoatNormalScale = this.clearcoatNormalScale.toArray()), this.sheenColorMap && this.sheenColorMap.isTexture && (n.sheenColorMap = this.sheenColorMap.toJSON(t).uuid), this.sheenRoughnessMap && this.sheenRoughnessMap.isTexture && (n.sheenRoughnessMap = this.sheenRoughnessMap.toJSON(t).uuid), this.dispersion !== void 0 && (n.dispersion = this.dispersion), this.iridescence !== void 0 && (n.iridescence = this.iridescence), this.iridescenceIOR !== void 0 && (n.iridescenceIOR = this.iridescenceIOR), this.iridescenceThicknessRange !== void 0 && (n.iridescenceThicknessRange = this.iridescenceThicknessRange), this.iridescenceMap && this.iridescenceMap.isTexture && (n.iridescenceMap = this.iridescenceMap.toJSON(t).uuid), this.iridescenceThicknessMap && this.iridescenceThicknessMap.isTexture && (n.iridescenceThicknessMap = this.iridescenceThicknessMap.toJSON(t).uuid), this.anisotropy !== void 0 && (n.anisotropy = this.anisotropy), this.anisotropyRotation !== void 0 && (n.anisotropyRotation = this.anisotropyRotation), this.anisotropyMap && this.anisotropyMap.isTexture && (n.anisotropyMap = this.anisotropyMap.toJSON(t).uuid), this.map && this.map.isTexture && (n.map = this.map.toJSON(t).uuid), this.matcap && this.matcap.isTexture && (n.matcap = this.matcap.toJSON(t).uuid), this.alphaMap && this.alphaMap.isTexture && (n.alphaMap = this.alphaMap.toJSON(t).uuid), this.lightMap && this.lightMap.isTexture && (n.lightMap = this.lightMap.toJSON(t).uuid, n.lightMapIntensity = this.lightMapIntensity), this.aoMap && this.aoMap.isTexture && (n.aoMap = this.aoMap.toJSON(t).uuid, n.aoMapIntensity = this.aoMapIntensity), this.bumpMap && this.bumpMap.isTexture && (n.bumpMap = this.bumpMap.toJSON(t).uuid, n.bumpScale = this.bumpScale), this.normalMap && this.normalMap.isTexture && (n.normalMap = this.normalMap.toJSON(t).uuid, n.normalMapType = this.normalMapType, n.normalScale = this.normalScale.toArray()), this.displacementMap && this.displacementMap.isTexture && (n.displacementMap = this.displacementMap.toJSON(t).uuid, n.displacementScale = this.displacementScale, n.displacementBias = this.displacementBias), this.roughnessMap && this.roughnessMap.isTexture && (n.roughnessMap = this.roughnessMap.toJSON(t).uuid), this.metalnessMap && this.metalnessMap.isTexture && (n.metalnessMap = this.metalnessMap.toJSON(t).uuid), this.emissiveMap && this.emissiveMap.isTexture && (n.emissiveMap = this.emissiveMap.toJSON(t).uuid), this.specularMap && this.specularMap.isTexture && (n.specularMap = this.specularMap.toJSON(t).uuid), this.specularIntensityMap && this.specularIntensityMap.isTexture && (n.specularIntensityMap = this.specularIntensityMap.toJSON(t).uuid), this.specularColorMap && this.specularColorMap.isTexture && (n.specularColorMap = this.specularColorMap.toJSON(t).uuid), this.envMap && this.envMap.isTexture && (n.envMap = this.envMap.toJSON(t).uuid, this.combine !== void 0 && (n.combine = this.combine)), this.envMapRotation !== void 0 && (n.envMapRotation = this.envMapRotation.toArray()), this.envMapIntensity !== void 0 && (n.envMapIntensity = this.envMapIntensity), this.reflectivity !== void 0 && (n.reflectivity = this.reflectivity), this.refractionRatio !== void 0 && (n.refractionRatio = this.refractionRatio), this.gradientMap && this.gradientMap.isTexture && (n.gradientMap = this.gradientMap.toJSON(t).uuid), this.transmission !== void 0 && (n.transmission = this.transmission), this.transmissionMap && this.transmissionMap.isTexture && (n.transmissionMap = this.transmissionMap.toJSON(t).uuid), this.thickness !== void 0 && (n.thickness = this.thickness), this.thicknessMap && this.thicknessMap.isTexture && (n.thicknessMap = this.thicknessMap.toJSON(t).uuid), this.attenuationDistance !== void 0 && this.attenuationDistance !== 1 / 0 && (n.attenuationDistance = this.attenuationDistance), this.attenuationColor !== void 0 && (n.attenuationColor = this.attenuationColor.getHex()), this.size !== void 0 && (n.size = this.size), this.shadowSide !== null && (n.shadowSide = this.shadowSide), this.sizeAttenuation !== void 0 && (n.sizeAttenuation = this.sizeAttenuation), this.blending !== or && (n.blending = this.blending), this.side !== ci && (n.side = this.side), this.vertexColors === !0 && (n.vertexColors = !0), this.opacity < 1 && (n.opacity = this.opacity), this.transparent === !0 && (n.transparent = !0), this.blendSrc !== Ba && (n.blendSrc = this.blendSrc), this.blendDst !== za && (n.blendDst = this.blendDst), this.blendEquation !== Ai && (n.blendEquation = this.blendEquation), this.blendSrcAlpha !== null && (n.blendSrcAlpha = this.blendSrcAlpha), this.blendDstAlpha !== null && (n.blendDstAlpha = this.blendDstAlpha), this.blendEquationAlpha !== null && (n.blendEquationAlpha = this.blendEquationAlpha), this.blendColor && this.blendColor.isColor && (n.blendColor = this.blendColor.getHex()), this.blendAlpha !== 0 && (n.blendAlpha = this.blendAlpha), this.depthFunc !== lr && (n.depthFunc = this.depthFunc), this.depthTest === !1 && (n.depthTest = this.depthTest), this.depthWrite === !1 && (n.depthWrite = this.depthWrite), this.colorWrite === !1 && (n.colorWrite = this.colorWrite), this.stencilWriteMask !== 255 && (n.stencilWriteMask = this.stencilWriteMask), this.stencilFunc !== nc && (n.stencilFunc = this.stencilFunc), this.stencilRef !== 0 && (n.stencilRef = this.stencilRef), this.stencilFuncMask !== 255 && (n.stencilFuncMask = this.stencilFuncMask), this.stencilFail !== Hi && (n.stencilFail = this.stencilFail), this.stencilZFail !== Hi && (n.stencilZFail = this.stencilZFail), this.stencilZPass !== Hi && (n.stencilZPass = this.stencilZPass), this.stencilWrite === !0 && (n.stencilWrite = this.stencilWrite), this.rotation !== void 0 && this.rotation !== 0 && (n.rotation = this.rotation), this.polygonOffset === !0 && (n.polygonOffset = !0), this.polygonOffsetFactor !== 0 && (n.polygonOffsetFactor = this.polygonOffsetFactor), this.polygonOffsetUnits !== 0 && (n.polygonOffsetUnits = this.polygonOffsetUnits), this.linewidth !== void 0 && this.linewidth !== 1 && (n.linewidth = this.linewidth), this.dashSize !== void 0 && (n.dashSize = this.dashSize), this.gapSize !== void 0 && (n.gapSize = this.gapSize), this.scale !== void 0 && (n.scale = this.scale), this.dithering === !0 && (n.dithering = !0), this.alphaTest > 0 && (n.alphaTest = this.alphaTest), this.alphaHash === !0 && (n.alphaHash = !0), this.alphaToCoverage === !0 && (n.alphaToCoverage = !0), this.premultipliedAlpha === !0 && (n.premultipliedAlpha = !0), this.forceSinglePass === !0 && (n.forceSinglePass = !0), this.wireframe === !0 && (n.wireframe = !0), this.wireframeLinewidth > 1 && (n.wireframeLinewidth = this.wireframeLinewidth), this.wireframeLinecap !== "round" && (n.wireframeLinecap = this.wireframeLinecap), this.wireframeLinejoin !== "round" && (n.wireframeLinejoin = this.wireframeLinejoin), this.flatShading === !0 && (n.flatShading = !0), this.visible === !1 && (n.visible = !1), this.toneMapped === !1 && (n.toneMapped = !1), this.fog === !1 && (n.fog = !1), Object.keys(this.userData).length > 0 && (n.userData = this.userData);
    function r(s) {
      const a = [];
      for (const o in s) {
        const c = s[o];
        delete c.metadata, a.push(c);
      }
      return a;
    }
    if (e) {
      const s = r(t.textures), a = r(t.images);
      s.length > 0 && (n.textures = s), a.length > 0 && (n.images = a);
    }
    return n;
  }
  /**
   * Returns a new material with copied values from this instance.
   *
   * @return {Material} A clone of this instance.
   */
  clone() {
    return new this.constructor().copy(this);
  }
  /**
   * Copies the values of the given material to this instance.
   *
   * @param {Material} source - The material to copy.
   * @return {Material} A reference to this instance.
   */
  copy(t) {
    this.name = t.name, this.blending = t.blending, this.side = t.side, this.vertexColors = t.vertexColors, this.opacity = t.opacity, this.transparent = t.transparent, this.blendSrc = t.blendSrc, this.blendDst = t.blendDst, this.blendEquation = t.blendEquation, this.blendSrcAlpha = t.blendSrcAlpha, this.blendDstAlpha = t.blendDstAlpha, this.blendEquationAlpha = t.blendEquationAlpha, this.blendColor.copy(t.blendColor), this.blendAlpha = t.blendAlpha, this.depthFunc = t.depthFunc, this.depthTest = t.depthTest, this.depthWrite = t.depthWrite, this.stencilWriteMask = t.stencilWriteMask, this.stencilFunc = t.stencilFunc, this.stencilRef = t.stencilRef, this.stencilFuncMask = t.stencilFuncMask, this.stencilFail = t.stencilFail, this.stencilZFail = t.stencilZFail, this.stencilZPass = t.stencilZPass, this.stencilWrite = t.stencilWrite;
    const e = t.clippingPlanes;
    let n = null;
    if (e !== null) {
      const r = e.length;
      n = new Array(r);
      for (let s = 0; s !== r; ++s)
        n[s] = e[s].clone();
    }
    return this.clippingPlanes = n, this.clipIntersection = t.clipIntersection, this.clipShadows = t.clipShadows, this.shadowSide = t.shadowSide, this.colorWrite = t.colorWrite, this.precision = t.precision, this.polygonOffset = t.polygonOffset, this.polygonOffsetFactor = t.polygonOffsetFactor, this.polygonOffsetUnits = t.polygonOffsetUnits, this.dithering = t.dithering, this.alphaTest = t.alphaTest, this.alphaHash = t.alphaHash, this.alphaToCoverage = t.alphaToCoverage, this.premultipliedAlpha = t.premultipliedAlpha, this.forceSinglePass = t.forceSinglePass, this.visible = t.visible, this.toneMapped = t.toneMapped, this.userData = JSON.parse(JSON.stringify(t.userData)), this;
  }
  /**
   * Frees the GPU-related resources allocated by this instance. Call this
   * method whenever this instance is no longer used in your app.
   *
   * @fires Material#dispose
   */
  dispose() {
    this.dispatchEvent({ type: "dispose" });
  }
  /**
   * Setting this property to `true` indicates the engine the material
   * needs to be recompiled.
   *
   * @type {boolean}
   * @default false
   * @param {boolean} value
   */
  set needsUpdate(t) {
    t === !0 && this.version++;
  }
}
class Ii extends Xs {
  /**
   * Constructs a new mesh basic material.
   *
   * @param {Object} [parameters] - An object with one or more properties
   * defining the material's appearance. Any property of the material
   * (including any property from inherited materials) can be passed
   * in here. Color values can be passed any type of value accepted
   * by {@link Color#set}.
   */
  constructor(t) {
    super(), this.isMeshBasicMaterial = !0, this.type = "MeshBasicMaterial", this.color = new ee(16777215), this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.specularMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new Vn(), this.combine = ll, this.reflectivity = 1, this.refractionRatio = 0.98, this.wireframe = !1, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.fog = !0, this.setValues(t);
  }
  copy(t) {
    return super.copy(t), this.color.copy(t.color), this.map = t.map, this.lightMap = t.lightMap, this.lightMapIntensity = t.lightMapIntensity, this.aoMap = t.aoMap, this.aoMapIntensity = t.aoMapIntensity, this.specularMap = t.specularMap, this.alphaMap = t.alphaMap, this.envMap = t.envMap, this.envMapRotation.copy(t.envMapRotation), this.combine = t.combine, this.reflectivity = t.reflectivity, this.refractionRatio = t.refractionRatio, this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this.wireframeLinecap = t.wireframeLinecap, this.wireframeLinejoin = t.wireframeLinejoin, this.fog = t.fog, this;
  }
}
const ye = /* @__PURE__ */ new W(), ms = /* @__PURE__ */ new qt();
let xh = 0;
class rn {
  /**
   * Constructs a new buffer attribute.
   *
   * @param {TypedArray} array - The array holding the attribute data.
   * @param {number} itemSize - The item size.
   * @param {boolean} [normalized=false] - Whether the data are normalized or not.
   */
  constructor(t, e, n = !1) {
    if (Array.isArray(t))
      throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");
    this.isBufferAttribute = !0, Object.defineProperty(this, "id", { value: xh++ }), this.name = "", this.array = t, this.itemSize = e, this.count = t !== void 0 ? t.length / e : 0, this.normalized = n, this.usage = ic, this.updateRanges = [], this.gpuType = bn, this.version = 0;
  }
  /**
   * A callback function that is executed after the renderer has transferred the attribute
   * array data to the GPU.
   */
  onUploadCallback() {
  }
  /**
   * Flag to indicate that this attribute has changed and should be re-sent to
   * the GPU. Set this to `true` when you modify the value of the array.
   *
   * @type {number}
   * @default false
   * @param {boolean} value
   */
  set needsUpdate(t) {
    t === !0 && this.version++;
  }
  /**
   * Sets the usage of this buffer attribute.
   *
   * @param {(StaticDrawUsage|DynamicDrawUsage|StreamDrawUsage|StaticReadUsage|DynamicReadUsage|StreamReadUsage|StaticCopyUsage|DynamicCopyUsage|StreamCopyUsage)} value - The usage to set.
   * @return {BufferAttribute} A reference to this buffer attribute.
   */
  setUsage(t) {
    return this.usage = t, this;
  }
  /**
   * Adds a range of data in the data array to be updated on the GPU.
   *
   * @param {number} start - Position at which to start update.
   * @param {number} count - The number of components to update.
   */
  addUpdateRange(t, e) {
    this.updateRanges.push({ start: t, count: e });
  }
  /**
   * Clears the update ranges.
   */
  clearUpdateRanges() {
    this.updateRanges.length = 0;
  }
  /**
   * Copies the values of the given buffer attribute to this instance.
   *
   * @param {BufferAttribute} source - The buffer attribute to copy.
   * @return {BufferAttribute} A reference to this instance.
   */
  copy(t) {
    return this.name = t.name, this.array = new t.array.constructor(t.array), this.itemSize = t.itemSize, this.count = t.count, this.normalized = t.normalized, this.usage = t.usage, this.gpuType = t.gpuType, this;
  }
  /**
   * Copies a vector from the given buffer attribute to this one. The start
   * and destination position in the attribute buffers are represented by the
   * given indices.
   *
   * @param {number} index1 - The destination index into this buffer attribute.
   * @param {BufferAttribute} attribute - The buffer attribute to copy from.
   * @param {number} index2 - The source index into the given buffer attribute.
   * @return {BufferAttribute} A reference to this instance.
   */
  copyAt(t, e, n) {
    t *= this.itemSize, n *= e.itemSize;
    for (let r = 0, s = this.itemSize; r < s; r++)
      this.array[t + r] = e.array[n + r];
    return this;
  }
  /**
   * Copies the given array data into this buffer attribute.
   *
   * @param {(TypedArray|Array)} array - The array to copy.
   * @return {BufferAttribute} A reference to this instance.
   */
  copyArray(t) {
    return this.array.set(t), this;
  }
  /**
   * Applies the given 3x3 matrix to the given attribute. Works with
   * item size `2` and `3`.
   *
   * @param {Matrix3} m - The matrix to apply.
   * @return {BufferAttribute} A reference to this instance.
   */
  applyMatrix3(t) {
    if (this.itemSize === 2)
      for (let e = 0, n = this.count; e < n; e++)
        ms.fromBufferAttribute(this, e), ms.applyMatrix3(t), this.setXY(e, ms.x, ms.y);
    else if (this.itemSize === 3)
      for (let e = 0, n = this.count; e < n; e++)
        ye.fromBufferAttribute(this, e), ye.applyMatrix3(t), this.setXYZ(e, ye.x, ye.y, ye.z);
    return this;
  }
  /**
   * Applies the given 4x4 matrix to the given attribute. Only works with
   * item size `3`.
   *
   * @param {Matrix4} m - The matrix to apply.
   * @return {BufferAttribute} A reference to this instance.
   */
  applyMatrix4(t) {
    for (let e = 0, n = this.count; e < n; e++)
      ye.fromBufferAttribute(this, e), ye.applyMatrix4(t), this.setXYZ(e, ye.x, ye.y, ye.z);
    return this;
  }
  /**
   * Applies the given 3x3 normal matrix to the given attribute. Only works with
   * item size `3`.
   *
   * @param {Matrix3} m - The normal matrix to apply.
   * @return {BufferAttribute} A reference to this instance.
   */
  applyNormalMatrix(t) {
    for (let e = 0, n = this.count; e < n; e++)
      ye.fromBufferAttribute(this, e), ye.applyNormalMatrix(t), this.setXYZ(e, ye.x, ye.y, ye.z);
    return this;
  }
  /**
   * Applies the given 4x4 matrix to the given attribute. Only works with
   * item size `3` and with direction vectors.
   *
   * @param {Matrix4} m - The matrix to apply.
   * @return {BufferAttribute} A reference to this instance.
   */
  transformDirection(t) {
    for (let e = 0, n = this.count; e < n; e++)
      ye.fromBufferAttribute(this, e), ye.transformDirection(t), this.setXYZ(e, ye.x, ye.y, ye.z);
    return this;
  }
  /**
   * Sets the given array data in the buffer attribute.
   *
   * @param {(TypedArray|Array)} value - The array data to set.
   * @param {number} [offset=0] - The offset in this buffer attribute's array.
   * @return {BufferAttribute} A reference to this instance.
   */
  set(t, e = 0) {
    return this.array.set(t, e), this;
  }
  /**
   * Returns the given component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @param {number} component - The component index.
   * @return {number} The returned value.
   */
  getComponent(t, e) {
    let n = this.array[t * this.itemSize + e];
    return this.normalized && (n = Tr(n, this.array)), n;
  }
  /**
   * Sets the given value to the given component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @param {number} component - The component index.
   * @param {number} value - The value to set.
   * @return {BufferAttribute} A reference to this instance.
   */
  setComponent(t, e, n) {
    return this.normalized && (n = Be(n, this.array)), this.array[t * this.itemSize + e] = n, this;
  }
  /**
   * Returns the x component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @return {number} The x component.
   */
  getX(t) {
    let e = this.array[t * this.itemSize];
    return this.normalized && (e = Tr(e, this.array)), e;
  }
  /**
   * Sets the x component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @param {number} x - The value to set.
   * @return {BufferAttribute} A reference to this instance.
   */
  setX(t, e) {
    return this.normalized && (e = Be(e, this.array)), this.array[t * this.itemSize] = e, this;
  }
  /**
   * Returns the y component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @return {number} The y component.
   */
  getY(t) {
    let e = this.array[t * this.itemSize + 1];
    return this.normalized && (e = Tr(e, this.array)), e;
  }
  /**
   * Sets the y component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @param {number} y - The value to set.
   * @return {BufferAttribute} A reference to this instance.
   */
  setY(t, e) {
    return this.normalized && (e = Be(e, this.array)), this.array[t * this.itemSize + 1] = e, this;
  }
  /**
   * Returns the z component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @return {number} The z component.
   */
  getZ(t) {
    let e = this.array[t * this.itemSize + 2];
    return this.normalized && (e = Tr(e, this.array)), e;
  }
  /**
   * Sets the z component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @param {number} z - The value to set.
   * @return {BufferAttribute} A reference to this instance.
   */
  setZ(t, e) {
    return this.normalized && (e = Be(e, this.array)), this.array[t * this.itemSize + 2] = e, this;
  }
  /**
   * Returns the w component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @return {number} The w component.
   */
  getW(t) {
    let e = this.array[t * this.itemSize + 3];
    return this.normalized && (e = Tr(e, this.array)), e;
  }
  /**
   * Sets the w component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @param {number} w - The value to set.
   * @return {BufferAttribute} A reference to this instance.
   */
  setW(t, e) {
    return this.normalized && (e = Be(e, this.array)), this.array[t * this.itemSize + 3] = e, this;
  }
  /**
   * Sets the x and y component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @param {number} x - The value for the x component to set.
   * @param {number} y - The value for the y component to set.
   * @return {BufferAttribute} A reference to this instance.
   */
  setXY(t, e, n) {
    return t *= this.itemSize, this.normalized && (e = Be(e, this.array), n = Be(n, this.array)), this.array[t + 0] = e, this.array[t + 1] = n, this;
  }
  /**
   * Sets the x, y and z component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @param {number} x - The value for the x component to set.
   * @param {number} y - The value for the y component to set.
   * @param {number} z - The value for the z component to set.
   * @return {BufferAttribute} A reference to this instance.
   */
  setXYZ(t, e, n, r) {
    return t *= this.itemSize, this.normalized && (e = Be(e, this.array), n = Be(n, this.array), r = Be(r, this.array)), this.array[t + 0] = e, this.array[t + 1] = n, this.array[t + 2] = r, this;
  }
  /**
   * Sets the x, y, z and w component of the vector at the given index.
   *
   * @param {number} index - The index into the buffer attribute.
   * @param {number} x - The value for the x component to set.
   * @param {number} y - The value for the y component to set.
   * @param {number} z - The value for the z component to set.
   * @param {number} w - The value for the w component to set.
   * @return {BufferAttribute} A reference to this instance.
   */
  setXYZW(t, e, n, r, s) {
    return t *= this.itemSize, this.normalized && (e = Be(e, this.array), n = Be(n, this.array), r = Be(r, this.array), s = Be(s, this.array)), this.array[t + 0] = e, this.array[t + 1] = n, this.array[t + 2] = r, this.array[t + 3] = s, this;
  }
  /**
   * Sets the given callback function that is executed after the Renderer has transferred
   * the attribute array data to the GPU. Can be used to perform clean-up operations after
   * the upload when attribute data are not needed anymore on the CPU side.
   *
   * @param {Function} callback - The `onUpload()` callback.
   * @return {BufferAttribute} A reference to this instance.
   */
  onUpload(t) {
    return this.onUploadCallback = t, this;
  }
  /**
   * Returns a new buffer attribute with copied values from this instance.
   *
   * @return {BufferAttribute} A clone of this instance.
   */
  clone() {
    return new this.constructor(this.array, this.itemSize).copy(this);
  }
  /**
   * Serializes the buffer attribute into JSON.
   *
   * @return {Object} A JSON object representing the serialized buffer attribute.
   */
  toJSON() {
    const t = {
      itemSize: this.itemSize,
      type: this.array.constructor.name,
      array: Array.from(this.array),
      normalized: this.normalized
    };
    return this.name !== "" && (t.name = this.name), this.usage !== ic && (t.usage = this.usage), t;
  }
}
class El extends rn {
  /**
   * Constructs a new buffer attribute.
   *
   * @param {(Array<number>|Uint16Array)} array - The array holding the attribute data.
   * @param {number} itemSize - The item size.
   * @param {boolean} [normalized=false] - Whether the data are normalized or not.
   */
  constructor(t, e, n) {
    super(new Uint16Array(t), e, n);
  }
}
class bl extends rn {
  /**
   * Constructs a new buffer attribute.
   *
   * @param {(Array<number>|Uint32Array)} array - The array holding the attribute data.
   * @param {number} itemSize - The item size.
   * @param {boolean} [normalized=false] - Whether the data are normalized or not.
   */
  constructor(t, e, n) {
    super(new Uint32Array(t), e, n);
  }
}
class Ee extends rn {
  /**
   * Constructs a new buffer attribute.
   *
   * @param {(Array<number>|Float32Array)} array - The array holding the attribute data.
   * @param {number} itemSize - The item size.
   * @param {boolean} [normalized=false] - Whether the data are normalized or not.
   */
  constructor(t, e, n) {
    super(new Float32Array(t), e, n);
  }
}
let Mh = 0;
const je = /* @__PURE__ */ new ge(), ya = /* @__PURE__ */ new We(), Ji = /* @__PURE__ */ new W(), Ke = /* @__PURE__ */ new Fi(), Cr = /* @__PURE__ */ new Fi(), Ae = /* @__PURE__ */ new W();
class an extends xr {
  /**
   * Constructs a new geometry.
   */
  constructor() {
    super(), this.isBufferGeometry = !0, Object.defineProperty(this, "id", { value: Mh++ }), this.uuid = ts(), this.name = "", this.type = "BufferGeometry", this.index = null, this.indirect = null, this.attributes = {}, this.morphAttributes = {}, this.morphTargetsRelative = !1, this.groups = [], this.boundingBox = null, this.boundingSphere = null, this.drawRange = { start: 0, count: 1 / 0 }, this.userData = {};
  }
  /**
   * Returns the index of this geometry.
   *
   * @return {?BufferAttribute} The index. Returns `null` if no index is defined.
   */
  getIndex() {
    return this.index;
  }
  /**
   * Sets the given index to this geometry.
   *
   * @param {Array<number>|BufferAttribute} index - The index to set.
   * @return {BufferGeometry} A reference to this instance.
   */
  setIndex(t) {
    return Array.isArray(t) ? this.index = new (xl(t) ? bl : El)(t, 1) : this.index = t, this;
  }
  /**
   * Sets the given indirect attribute to this geometry.
   *
   * @param {BufferAttribute} indirect - The attribute holding indirect draw calls.
   * @return {BufferGeometry} A reference to this instance.
   */
  setIndirect(t) {
    return this.indirect = t, this;
  }
  /**
   * Returns the indirect attribute of this geometry.
   *
   * @return {?BufferAttribute} The indirect attribute. Returns `null` if no indirect attribute is defined.
   */
  getIndirect() {
    return this.indirect;
  }
  /**
   * Returns the buffer attribute for the given name.
   *
   * @param {string} name - The attribute name.
   * @return {BufferAttribute|InterleavedBufferAttribute|undefined} The buffer attribute.
   * Returns `undefined` if not attribute has been found.
   */
  getAttribute(t) {
    return this.attributes[t];
  }
  /**
   * Sets the given attribute for the given name.
   *
   * @param {string} name - The attribute name.
   * @param {BufferAttribute|InterleavedBufferAttribute} attribute - The attribute to set.
   * @return {BufferGeometry} A reference to this instance.
   */
  setAttribute(t, e) {
    return this.attributes[t] = e, this;
  }
  /**
   * Deletes the attribute for the given name.
   *
   * @param {string} name - The attribute name to delete.
   * @return {BufferGeometry} A reference to this instance.
   */
  deleteAttribute(t) {
    return delete this.attributes[t], this;
  }
  /**
   * Returns `true` if this geometry has an attribute for the given name.
   *
   * @param {string} name - The attribute name.
   * @return {boolean} Whether this geometry has an attribute for the given name or not.
   */
  hasAttribute(t) {
    return this.attributes[t] !== void 0;
  }
  /**
   * Adds a group to this geometry.
   *
   * @param {number} start - The first element in this draw call. That is the first
   * vertex for non-indexed geometry, otherwise the first triangle index.
   * @param {number} count - Specifies how many vertices (or indices) are part of this group.
   * @param {number} [materialIndex=0] - The material array index to use.
   */
  addGroup(t, e, n = 0) {
    this.groups.push({
      start: t,
      count: e,
      materialIndex: n
    });
  }
  /**
   * Clears all groups.
   */
  clearGroups() {
    this.groups = [];
  }
  /**
   * Sets the draw range for this geometry.
   *
   * @param {number} start - The first vertex for non-indexed geometry, otherwise the first triangle index.
   * @param {number} count - For non-indexed BufferGeometry, `count` is the number of vertices to render.
   * For indexed BufferGeometry, `count` is the number of indices to render.
   */
  setDrawRange(t, e) {
    this.drawRange.start = t, this.drawRange.count = e;
  }
  /**
   * Applies the given 4x4 transformation matrix to the geometry.
   *
   * @param {Matrix4} matrix - The matrix to apply.
   * @return {BufferGeometry} A reference to this instance.
   */
  applyMatrix4(t) {
    const e = this.attributes.position;
    e !== void 0 && (e.applyMatrix4(t), e.needsUpdate = !0);
    const n = this.attributes.normal;
    if (n !== void 0) {
      const s = new Kt().getNormalMatrix(t);
      n.applyNormalMatrix(s), n.needsUpdate = !0;
    }
    const r = this.attributes.tangent;
    return r !== void 0 && (r.transformDirection(t), r.needsUpdate = !0), this.boundingBox !== null && this.computeBoundingBox(), this.boundingSphere !== null && this.computeBoundingSphere(), this;
  }
  /**
   * Applies the rotation represented by the Quaternion to the geometry.
   *
   * @param {Quaternion} q - The Quaternion to apply.
   * @return {BufferGeometry} A reference to this instance.
   */
  applyQuaternion(t) {
    return je.makeRotationFromQuaternion(t), this.applyMatrix4(je), this;
  }
  /**
   * Rotates the geometry about the X axis. This is typically done as a one time
   * operation, and not during a loop. Use {@link Object3D#rotation} for typical
   * real-time mesh rotation.
   *
   * @param {number} angle - The angle in radians.
   * @return {BufferGeometry} A reference to this instance.
   */
  rotateX(t) {
    return je.makeRotationX(t), this.applyMatrix4(je), this;
  }
  /**
   * Rotates the geometry about the Y axis. This is typically done as a one time
   * operation, and not during a loop. Use {@link Object3D#rotation} for typical
   * real-time mesh rotation.
   *
   * @param {number} angle - The angle in radians.
   * @return {BufferGeometry} A reference to this instance.
   */
  rotateY(t) {
    return je.makeRotationY(t), this.applyMatrix4(je), this;
  }
  /**
   * Rotates the geometry about the Z axis. This is typically done as a one time
   * operation, and not during a loop. Use {@link Object3D#rotation} for typical
   * real-time mesh rotation.
   *
   * @param {number} angle - The angle in radians.
   * @return {BufferGeometry} A reference to this instance.
   */
  rotateZ(t) {
    return je.makeRotationZ(t), this.applyMatrix4(je), this;
  }
  /**
   * Translates the geometry. This is typically done as a one time
   * operation, and not during a loop. Use {@link Object3D#position} for typical
   * real-time mesh rotation.
   *
   * @param {number} x - The x offset.
   * @param {number} y - The y offset.
   * @param {number} z - The z offset.
   * @return {BufferGeometry} A reference to this instance.
   */
  translate(t, e, n) {
    return je.makeTranslation(t, e, n), this.applyMatrix4(je), this;
  }
  /**
   * Scales the geometry. This is typically done as a one time
   * operation, and not during a loop. Use {@link Object3D#scale} for typical
   * real-time mesh rotation.
   *
   * @param {number} x - The x scale.
   * @param {number} y - The y scale.
   * @param {number} z - The z scale.
   * @return {BufferGeometry} A reference to this instance.
   */
  scale(t, e, n) {
    return je.makeScale(t, e, n), this.applyMatrix4(je), this;
  }
  /**
   * Rotates the geometry to face a point in 3D space. This is typically done as a one time
   * operation, and not during a loop. Use {@link Object3D#lookAt} for typical
   * real-time mesh rotation.
   *
   * @param {Vector3} vector - The target point.
   * @return {BufferGeometry} A reference to this instance.
   */
  lookAt(t) {
    return ya.lookAt(t), ya.updateMatrix(), this.applyMatrix4(ya.matrix), this;
  }
  /**
   * Center the geometry based on its bounding box.
   *
   * @return {BufferGeometry} A reference to this instance.
   */
  center() {
    return this.computeBoundingBox(), this.boundingBox.getCenter(Ji).negate(), this.translate(Ji.x, Ji.y, Ji.z), this;
  }
  /**
   * Defines a geometry by creating a `position` attribute based on the given array of points. The array
   * can hold 2D or 3D vectors. When using two-dimensional data, the `z` coordinate for all vertices is
   * set to `0`.
   *
   * If the method is used with an existing `position` attribute, the vertex data are overwritten with the
   * data from the array. The length of the array must match the vertex count.
   *
   * @param {Array<Vector2>|Array<Vector3>} points - The points.
   * @return {BufferGeometry} A reference to this instance.
   */
  setFromPoints(t) {
    const e = this.getAttribute("position");
    if (e === void 0) {
      const n = [];
      for (let r = 0, s = t.length; r < s; r++) {
        const a = t[r];
        n.push(a.x, a.y, a.z || 0);
      }
      this.setAttribute("position", new Ee(n, 3));
    } else {
      const n = Math.min(t.length, e.count);
      for (let r = 0; r < n; r++) {
        const s = t[r];
        e.setXYZ(r, s.x, s.y, s.z || 0);
      }
      t.length > e.count && console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."), e.needsUpdate = !0;
    }
    return this;
  }
  /**
   * Computes the bounding box of the geometry, and updates the `boundingBox` member.
   * The bounding box is not computed by the engine; it must be computed by your app.
   * You may need to recompute the bounding box if the geometry vertices are modified.
   */
  computeBoundingBox() {
    this.boundingBox === null && (this.boundingBox = new Fi());
    const t = this.attributes.position, e = this.morphAttributes.position;
    if (t && t.isGLBufferAttribute) {
      console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.", this), this.boundingBox.set(
        new W(-1 / 0, -1 / 0, -1 / 0),
        new W(1 / 0, 1 / 0, 1 / 0)
      );
      return;
    }
    if (t !== void 0) {
      if (this.boundingBox.setFromBufferAttribute(t), e)
        for (let n = 0, r = e.length; n < r; n++) {
          const s = e[n];
          Ke.setFromBufferAttribute(s), this.morphTargetsRelative ? (Ae.addVectors(this.boundingBox.min, Ke.min), this.boundingBox.expandByPoint(Ae), Ae.addVectors(this.boundingBox.max, Ke.max), this.boundingBox.expandByPoint(Ae)) : (this.boundingBox.expandByPoint(Ke.min), this.boundingBox.expandByPoint(Ke.max));
        }
    } else
      this.boundingBox.makeEmpty();
    (isNaN(this.boundingBox.min.x) || isNaN(this.boundingBox.min.y) || isNaN(this.boundingBox.min.z)) && console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.', this);
  }
  /**
   * Computes the bounding sphere of the geometry, and updates the `boundingSphere` member.
   * The engine automatically computes the bounding sphere when it is needed, e.g., for ray casting or view frustum culling.
   * You may need to recompute the bounding sphere if the geometry vertices are modified.
   */
  computeBoundingSphere() {
    this.boundingSphere === null && (this.boundingSphere = new ns());
    const t = this.attributes.position, e = this.morphAttributes.position;
    if (t && t.isGLBufferAttribute) {
      console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.", this), this.boundingSphere.set(new W(), 1 / 0);
      return;
    }
    if (t) {
      const n = this.boundingSphere.center;
      if (Ke.setFromBufferAttribute(t), e)
        for (let s = 0, a = e.length; s < a; s++) {
          const o = e[s];
          Cr.setFromBufferAttribute(o), this.morphTargetsRelative ? (Ae.addVectors(Ke.min, Cr.min), Ke.expandByPoint(Ae), Ae.addVectors(Ke.max, Cr.max), Ke.expandByPoint(Ae)) : (Ke.expandByPoint(Cr.min), Ke.expandByPoint(Cr.max));
        }
      Ke.getCenter(n);
      let r = 0;
      for (let s = 0, a = t.count; s < a; s++)
        Ae.fromBufferAttribute(t, s), r = Math.max(r, n.distanceToSquared(Ae));
      if (e)
        for (let s = 0, a = e.length; s < a; s++) {
          const o = e[s], c = this.morphTargetsRelative;
          for (let l = 0, u = o.count; l < u; l++)
            Ae.fromBufferAttribute(o, l), c && (Ji.fromBufferAttribute(t, l), Ae.add(Ji)), r = Math.max(r, n.distanceToSquared(Ae));
        }
      this.boundingSphere.radius = Math.sqrt(r), isNaN(this.boundingSphere.radius) && console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.', this);
    }
  }
  /**
   * Calculates and adds a tangent attribute to this geometry.
   *
   * The computation is only supported for indexed geometries and if position, normal, and uv attributes
   * are defined. When using a tangent space normal map, prefer the MikkTSpace algorithm provided by
   * {@link BufferGeometryUtils#computeMikkTSpaceTangents} instead.
   */
  computeTangents() {
    const t = this.index, e = this.attributes;
    if (t === null || e.position === void 0 || e.normal === void 0 || e.uv === void 0) {
      console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");
      return;
    }
    const n = e.position, r = e.normal, s = e.uv;
    this.hasAttribute("tangent") === !1 && this.setAttribute("tangent", new rn(new Float32Array(4 * n.count), 4));
    const a = this.getAttribute("tangent"), o = [], c = [];
    for (let A = 0; A < n.count; A++)
      o[A] = new W(), c[A] = new W();
    const l = new W(), u = new W(), f = new W(), d = new qt(), p = new qt(), _ = new qt(), y = new W(), g = new W();
    function m(A, M, S) {
      l.fromBufferAttribute(n, A), u.fromBufferAttribute(n, M), f.fromBufferAttribute(n, S), d.fromBufferAttribute(s, A), p.fromBufferAttribute(s, M), _.fromBufferAttribute(s, S), u.sub(l), f.sub(l), p.sub(d), _.sub(d);
      const R = 1 / (p.x * _.y - _.x * p.y);
      isFinite(R) && (y.copy(u).multiplyScalar(_.y).addScaledVector(f, -p.y).multiplyScalar(R), g.copy(f).multiplyScalar(p.x).addScaledVector(u, -_.x).multiplyScalar(R), o[A].add(y), o[M].add(y), o[S].add(y), c[A].add(g), c[M].add(g), c[S].add(g));
    }
    let b = this.groups;
    b.length === 0 && (b = [{
      start: 0,
      count: t.count
    }]);
    for (let A = 0, M = b.length; A < M; ++A) {
      const S = b[A], R = S.start, P = S.count;
      for (let O = R, D = R + P; O < D; O += 3)
        m(
          t.getX(O + 0),
          t.getX(O + 1),
          t.getX(O + 2)
        );
    }
    const T = new W(), E = new W(), h = new W(), v = new W();
    function x(A) {
      h.fromBufferAttribute(r, A), v.copy(h);
      const M = o[A];
      T.copy(M), T.sub(h.multiplyScalar(h.dot(M))).normalize(), E.crossVectors(v, M);
      const R = E.dot(c[A]) < 0 ? -1 : 1;
      a.setXYZW(A, T.x, T.y, T.z, R);
    }
    for (let A = 0, M = b.length; A < M; ++A) {
      const S = b[A], R = S.start, P = S.count;
      for (let O = R, D = R + P; O < D; O += 3)
        x(t.getX(O + 0)), x(t.getX(O + 1)), x(t.getX(O + 2));
    }
  }
  /**
   * Computes vertex normals for the given vertex data. For indexed geometries, the method sets
   * each vertex normal to be the average of the face normals of the faces that share that vertex.
   * For non-indexed geometries, vertices are not shared, and the method sets each vertex normal
   * to be the same as the face normal.
   */
  computeVertexNormals() {
    const t = this.index, e = this.getAttribute("position");
    if (e !== void 0) {
      let n = this.getAttribute("normal");
      if (n === void 0)
        n = new rn(new Float32Array(e.count * 3), 3), this.setAttribute("normal", n);
      else
        for (let d = 0, p = n.count; d < p; d++)
          n.setXYZ(d, 0, 0, 0);
      const r = new W(), s = new W(), a = new W(), o = new W(), c = new W(), l = new W(), u = new W(), f = new W();
      if (t)
        for (let d = 0, p = t.count; d < p; d += 3) {
          const _ = t.getX(d + 0), y = t.getX(d + 1), g = t.getX(d + 2);
          r.fromBufferAttribute(e, _), s.fromBufferAttribute(e, y), a.fromBufferAttribute(e, g), u.subVectors(a, s), f.subVectors(r, s), u.cross(f), o.fromBufferAttribute(n, _), c.fromBufferAttribute(n, y), l.fromBufferAttribute(n, g), o.add(u), c.add(u), l.add(u), n.setXYZ(_, o.x, o.y, o.z), n.setXYZ(y, c.x, c.y, c.z), n.setXYZ(g, l.x, l.y, l.z);
        }
      else
        for (let d = 0, p = e.count; d < p; d += 3)
          r.fromBufferAttribute(e, d + 0), s.fromBufferAttribute(e, d + 1), a.fromBufferAttribute(e, d + 2), u.subVectors(a, s), f.subVectors(r, s), u.cross(f), n.setXYZ(d + 0, u.x, u.y, u.z), n.setXYZ(d + 1, u.x, u.y, u.z), n.setXYZ(d + 2, u.x, u.y, u.z);
      this.normalizeNormals(), n.needsUpdate = !0;
    }
  }
  /**
   * Ensures every normal vector in a geometry will have a magnitude of `1`. This will
   * correct lighting on the geometry surfaces.
   */
  normalizeNormals() {
    const t = this.attributes.normal;
    for (let e = 0, n = t.count; e < n; e++)
      Ae.fromBufferAttribute(t, e), Ae.normalize(), t.setXYZ(e, Ae.x, Ae.y, Ae.z);
  }
  /**
   * Return a new non-index version of this indexed geometry. If the geometry
   * is already non-indexed, the method is a NOOP.
   *
   * @return {BufferGeometry} The non-indexed version of this indexed geometry.
   */
  toNonIndexed() {
    function t(o, c) {
      const l = o.array, u = o.itemSize, f = o.normalized, d = new l.constructor(c.length * u);
      let p = 0, _ = 0;
      for (let y = 0, g = c.length; y < g; y++) {
        o.isInterleavedBufferAttribute ? p = c[y] * o.data.stride + o.offset : p = c[y] * u;
        for (let m = 0; m < u; m++)
          d[_++] = l[p++];
      }
      return new rn(d, u, f);
    }
    if (this.index === null)
      return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."), this;
    const e = new an(), n = this.index.array, r = this.attributes;
    for (const o in r) {
      const c = r[o], l = t(c, n);
      e.setAttribute(o, l);
    }
    const s = this.morphAttributes;
    for (const o in s) {
      const c = [], l = s[o];
      for (let u = 0, f = l.length; u < f; u++) {
        const d = l[u], p = t(d, n);
        c.push(p);
      }
      e.morphAttributes[o] = c;
    }
    e.morphTargetsRelative = this.morphTargetsRelative;
    const a = this.groups;
    for (let o = 0, c = a.length; o < c; o++) {
      const l = a[o];
      e.addGroup(l.start, l.count, l.materialIndex);
    }
    return e;
  }
  /**
   * Serializes the geometry into JSON.
   *
   * @return {Object} A JSON object representing the serialized geometry.
   */
  toJSON() {
    const t = {
      metadata: {
        version: 4.7,
        type: "BufferGeometry",
        generator: "BufferGeometry.toJSON"
      }
    };
    if (t.uuid = this.uuid, t.type = this.type, this.name !== "" && (t.name = this.name), Object.keys(this.userData).length > 0 && (t.userData = this.userData), this.parameters !== void 0) {
      const c = this.parameters;
      for (const l in c)
        c[l] !== void 0 && (t[l] = c[l]);
      return t;
    }
    t.data = { attributes: {} };
    const e = this.index;
    e !== null && (t.data.index = {
      type: e.array.constructor.name,
      array: Array.prototype.slice.call(e.array)
    });
    const n = this.attributes;
    for (const c in n) {
      const l = n[c];
      t.data.attributes[c] = l.toJSON(t.data);
    }
    const r = {};
    let s = !1;
    for (const c in this.morphAttributes) {
      const l = this.morphAttributes[c], u = [];
      for (let f = 0, d = l.length; f < d; f++) {
        const p = l[f];
        u.push(p.toJSON(t.data));
      }
      u.length > 0 && (r[c] = u, s = !0);
    }
    s && (t.data.morphAttributes = r, t.data.morphTargetsRelative = this.morphTargetsRelative);
    const a = this.groups;
    a.length > 0 && (t.data.groups = JSON.parse(JSON.stringify(a)));
    const o = this.boundingSphere;
    return o !== null && (t.data.boundingSphere = o.toJSON()), t;
  }
  /**
   * Returns a new geometry with copied values from this instance.
   *
   * @return {BufferGeometry} A clone of this instance.
   */
  clone() {
    return new this.constructor().copy(this);
  }
  /**
   * Copies the values of the given geometry to this instance.
   *
   * @param {BufferGeometry} source - The geometry to copy.
   * @return {BufferGeometry} A reference to this instance.
   */
  copy(t) {
    this.index = null, this.attributes = {}, this.morphAttributes = {}, this.groups = [], this.boundingBox = null, this.boundingSphere = null;
    const e = {};
    this.name = t.name;
    const n = t.index;
    n !== null && this.setIndex(n.clone());
    const r = t.attributes;
    for (const l in r) {
      const u = r[l];
      this.setAttribute(l, u.clone(e));
    }
    const s = t.morphAttributes;
    for (const l in s) {
      const u = [], f = s[l];
      for (let d = 0, p = f.length; d < p; d++)
        u.push(f[d].clone(e));
      this.morphAttributes[l] = u;
    }
    this.morphTargetsRelative = t.morphTargetsRelative;
    const a = t.groups;
    for (let l = 0, u = a.length; l < u; l++) {
      const f = a[l];
      this.addGroup(f.start, f.count, f.materialIndex);
    }
    const o = t.boundingBox;
    o !== null && (this.boundingBox = o.clone());
    const c = t.boundingSphere;
    return c !== null && (this.boundingSphere = c.clone()), this.drawRange.start = t.drawRange.start, this.drawRange.count = t.drawRange.count, this.userData = t.userData, this;
  }
  /**
   * Frees the GPU-related resources allocated by this instance. Call this
   * method whenever this instance is no longer used in your app.
   *
   * @fires BufferGeometry#dispose
   */
  dispose() {
    this.dispatchEvent({ type: "dispose" });
  }
}
const _c = /* @__PURE__ */ new ge(), vi = /* @__PURE__ */ new hh(), gs = /* @__PURE__ */ new ns(), vc = /* @__PURE__ */ new W(), _s = /* @__PURE__ */ new W(), vs = /* @__PURE__ */ new W(), xs = /* @__PURE__ */ new W(), Sa = /* @__PURE__ */ new W(), Ms = /* @__PURE__ */ new W(), xc = /* @__PURE__ */ new W(), ys = /* @__PURE__ */ new W();
class Se extends We {
  /**
   * Constructs a new mesh.
   *
   * @param {BufferGeometry} [geometry] - The mesh geometry.
   * @param {Material|Array<Material>} [material] - The mesh material.
   */
  constructor(t = new an(), e = new Ii()) {
    super(), this.isMesh = !0, this.type = "Mesh", this.geometry = t, this.material = e, this.morphTargetDictionary = void 0, this.morphTargetInfluences = void 0, this.count = 1, this.updateMorphTargets();
  }
  copy(t, e) {
    return super.copy(t, e), t.morphTargetInfluences !== void 0 && (this.morphTargetInfluences = t.morphTargetInfluences.slice()), t.morphTargetDictionary !== void 0 && (this.morphTargetDictionary = Object.assign({}, t.morphTargetDictionary)), this.material = Array.isArray(t.material) ? t.material.slice() : t.material, this.geometry = t.geometry, this;
  }
  /**
   * Sets the values of {@link Mesh#morphTargetDictionary} and {@link Mesh#morphTargetInfluences}
   * to make sure existing morph targets can influence this 3D object.
   */
  updateMorphTargets() {
    const e = this.geometry.morphAttributes, n = Object.keys(e);
    if (n.length > 0) {
      const r = e[n[0]];
      if (r !== void 0) {
        this.morphTargetInfluences = [], this.morphTargetDictionary = {};
        for (let s = 0, a = r.length; s < a; s++) {
          const o = r[s].name || String(s);
          this.morphTargetInfluences.push(0), this.morphTargetDictionary[o] = s;
        }
      }
    }
  }
  /**
   * Returns the local-space position of the vertex at the given index, taking into
   * account the current animation state of both morph targets and skinning.
   *
   * @param {number} index - The vertex index.
   * @param {Vector3} target - The target object that is used to store the method's result.
   * @return {Vector3} The vertex position in local space.
   */
  getVertexPosition(t, e) {
    const n = this.geometry, r = n.attributes.position, s = n.morphAttributes.position, a = n.morphTargetsRelative;
    e.fromBufferAttribute(r, t);
    const o = this.morphTargetInfluences;
    if (s && o) {
      Ms.set(0, 0, 0);
      for (let c = 0, l = s.length; c < l; c++) {
        const u = o[c], f = s[c];
        u !== 0 && (Sa.fromBufferAttribute(f, t), a ? Ms.addScaledVector(Sa, u) : Ms.addScaledVector(Sa.sub(e), u));
      }
      e.add(Ms);
    }
    return e;
  }
  /**
   * Computes intersection points between a casted ray and this line.
   *
   * @param {Raycaster} raycaster - The raycaster.
   * @param {Array<Object>} intersects - The target array that holds the intersection points.
   */
  raycast(t, e) {
    const n = this.geometry, r = this.material, s = this.matrixWorld;
    r !== void 0 && (n.boundingSphere === null && n.computeBoundingSphere(), gs.copy(n.boundingSphere), gs.applyMatrix4(s), vi.copy(t.ray).recast(t.near), !(gs.containsPoint(vi.origin) === !1 && (vi.intersectSphere(gs, vc) === null || vi.origin.distanceToSquared(vc) > (t.far - t.near) ** 2)) && (_c.copy(s).invert(), vi.copy(t.ray).applyMatrix4(_c), !(n.boundingBox !== null && vi.intersectsBox(n.boundingBox) === !1) && this._computeIntersections(t, e, vi)));
  }
  _computeIntersections(t, e, n) {
    let r;
    const s = this.geometry, a = this.material, o = s.index, c = s.attributes.position, l = s.attributes.uv, u = s.attributes.uv1, f = s.attributes.normal, d = s.groups, p = s.drawRange;
    if (o !== null)
      if (Array.isArray(a))
        for (let _ = 0, y = d.length; _ < y; _++) {
          const g = d[_], m = a[g.materialIndex], b = Math.max(g.start, p.start), T = Math.min(o.count, Math.min(g.start + g.count, p.start + p.count));
          for (let E = b, h = T; E < h; E += 3) {
            const v = o.getX(E), x = o.getX(E + 1), A = o.getX(E + 2);
            r = Ss(this, m, t, n, l, u, f, v, x, A), r && (r.faceIndex = Math.floor(E / 3), r.face.materialIndex = g.materialIndex, e.push(r));
          }
        }
      else {
        const _ = Math.max(0, p.start), y = Math.min(o.count, p.start + p.count);
        for (let g = _, m = y; g < m; g += 3) {
          const b = o.getX(g), T = o.getX(g + 1), E = o.getX(g + 2);
          r = Ss(this, a, t, n, l, u, f, b, T, E), r && (r.faceIndex = Math.floor(g / 3), e.push(r));
        }
      }
    else if (c !== void 0)
      if (Array.isArray(a))
        for (let _ = 0, y = d.length; _ < y; _++) {
          const g = d[_], m = a[g.materialIndex], b = Math.max(g.start, p.start), T = Math.min(c.count, Math.min(g.start + g.count, p.start + p.count));
          for (let E = b, h = T; E < h; E += 3) {
            const v = E, x = E + 1, A = E + 2;
            r = Ss(this, m, t, n, l, u, f, v, x, A), r && (r.faceIndex = Math.floor(E / 3), r.face.materialIndex = g.materialIndex, e.push(r));
          }
        }
      else {
        const _ = Math.max(0, p.start), y = Math.min(c.count, p.start + p.count);
        for (let g = _, m = y; g < m; g += 3) {
          const b = g, T = g + 1, E = g + 2;
          r = Ss(this, a, t, n, l, u, f, b, T, E), r && (r.faceIndex = Math.floor(g / 3), e.push(r));
        }
      }
  }
}
function yh(i, t, e, n, r, s, a, o) {
  let c;
  if (t.side === Ve ? c = n.intersectTriangle(a, s, r, !0, o) : c = n.intersectTriangle(r, s, a, t.side === ci, o), c === null) return null;
  ys.copy(o), ys.applyMatrix4(i.matrixWorld);
  const l = e.ray.origin.distanceTo(ys);
  return l < e.near || l > e.far ? null : {
    distance: l,
    point: ys.clone(),
    object: i
  };
}
function Ss(i, t, e, n, r, s, a, o, c, l) {
  i.getVertexPosition(o, _s), i.getVertexPosition(c, vs), i.getVertexPosition(l, xs);
  const u = yh(i, t, e, n, _s, vs, xs, xc);
  if (u) {
    const f = new W();
    gn.getBarycoord(xc, _s, vs, xs, f), r && (u.uv = gn.getInterpolatedAttribute(r, o, c, l, f, new qt())), s && (u.uv1 = gn.getInterpolatedAttribute(s, o, c, l, f, new qt())), a && (u.normal = gn.getInterpolatedAttribute(a, o, c, l, f, new W()), u.normal.dot(n.direction) > 0 && u.normal.multiplyScalar(-1));
    const d = {
      a: o,
      b: c,
      c: l,
      normal: new W(),
      materialIndex: 0
    };
    gn.getNormal(_s, vs, xs, d.normal), u.face = d, u.barycoord = f;
  }
  return u;
}
class is extends an {
  /**
   * Constructs a new box geometry.
   *
   * @param {number} [width=1] - The width. That is, the length of the edges parallel to the X axis.
   * @param {number} [height=1] - The height. That is, the length of the edges parallel to the Y axis.
   * @param {number} [depth=1] - The depth. That is, the length of the edges parallel to the Z axis.
   * @param {number} [widthSegments=1] - Number of segmented rectangular faces along the width of the sides.
   * @param {number} [heightSegments=1] - Number of segmented rectangular faces along the height of the sides.
   * @param {number} [depthSegments=1] - Number of segmented rectangular faces along the depth of the sides.
   */
  constructor(t = 1, e = 1, n = 1, r = 1, s = 1, a = 1) {
    super(), this.type = "BoxGeometry", this.parameters = {
      width: t,
      height: e,
      depth: n,
      widthSegments: r,
      heightSegments: s,
      depthSegments: a
    };
    const o = this;
    r = Math.floor(r), s = Math.floor(s), a = Math.floor(a);
    const c = [], l = [], u = [], f = [];
    let d = 0, p = 0;
    _("z", "y", "x", -1, -1, n, e, t, a, s, 0), _("z", "y", "x", 1, -1, n, e, -t, a, s, 1), _("x", "z", "y", 1, 1, t, n, e, r, a, 2), _("x", "z", "y", 1, -1, t, n, -e, r, a, 3), _("x", "y", "z", 1, -1, t, e, n, r, s, 4), _("x", "y", "z", -1, -1, t, e, -n, r, s, 5), this.setIndex(c), this.setAttribute("position", new Ee(l, 3)), this.setAttribute("normal", new Ee(u, 3)), this.setAttribute("uv", new Ee(f, 2));
    function _(y, g, m, b, T, E, h, v, x, A, M) {
      const S = E / x, R = h / A, P = E / 2, O = h / 2, D = v / 2, N = x + 1, F = A + 1;
      let $ = 0, U = 0;
      const z = new W();
      for (let G = 0; G < F; G++) {
        const B = G * R - O;
        for (let X = 0; X < N; X++) {
          const q = X * S - P;
          z[y] = q * b, z[g] = B * T, z[m] = D, l.push(z.x, z.y, z.z), z[y] = 0, z[g] = 0, z[m] = v > 0 ? 1 : -1, u.push(z.x, z.y, z.z), f.push(X / x), f.push(1 - G / A), $ += 1;
        }
      }
      for (let G = 0; G < A; G++)
        for (let B = 0; B < x; B++) {
          const X = d + B + N * G, q = d + B + N * (G + 1), xt = d + (B + 1) + N * (G + 1), Et = d + (B + 1) + N * G;
          c.push(X, q, Et), c.push(q, xt, Et), U += 6;
        }
      o.addGroup(p, U, M), p += U, d += $;
    }
  }
  copy(t) {
    return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
  }
  /**
   * Factory method for creating an instance of this class from the given
   * JSON object.
   *
   * @param {Object} data - A JSON object representing the serialized geometry.
   * @return {BoxGeometry} A new instance.
   */
  static fromJSON(t) {
    return new is(t.width, t.height, t.depth, t.widthSegments, t.heightSegments, t.depthSegments);
  }
}
function dr(i) {
  const t = {};
  for (const e in i) {
    t[e] = {};
    for (const n in i[e]) {
      const r = i[e][n];
      r && (r.isColor || r.isMatrix3 || r.isMatrix4 || r.isVector2 || r.isVector3 || r.isVector4 || r.isTexture || r.isQuaternion) ? r.isRenderTargetTexture ? (console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."), t[e][n] = null) : t[e][n] = r.clone() : Array.isArray(r) ? t[e][n] = r.slice() : t[e][n] = r;
    }
  }
  return t;
}
function Fe(i) {
  const t = {};
  for (let e = 0; e < i.length; e++) {
    const n = dr(i[e]);
    for (const r in n)
      t[r] = n[r];
  }
  return t;
}
function Sh(i) {
  const t = [];
  for (let e = 0; e < i.length; e++)
    t.push(i[e].clone());
  return t;
}
function Tl(i) {
  const t = i.getRenderTarget();
  return t === null ? i.outputColorSpace : t.isXRRenderTarget === !0 ? t.texture.colorSpace : se.workingColorSpace;
}
const Eh = { clone: dr, merge: Fe };
var bh = `void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`, Th = `void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;
class sn extends Xs {
  /**
   * Constructs a new shader material.
   *
   * @param {Object} [parameters] - An object with one or more properties
   * defining the material's appearance. Any property of the material
   * (including any property from inherited materials) can be passed
   * in here. Color values can be passed any type of value accepted
   * by {@link Color#set}.
   */
  constructor(t) {
    super(), this.isShaderMaterial = !0, this.type = "ShaderMaterial", this.defines = {}, this.uniforms = {}, this.uniformsGroups = [], this.vertexShader = bh, this.fragmentShader = Th, this.linewidth = 1, this.wireframe = !1, this.wireframeLinewidth = 1, this.fog = !1, this.lights = !1, this.clipping = !1, this.forceSinglePass = !0, this.extensions = {
      clipCullDistance: !1,
      // set to use vertex shader clipping
      multiDraw: !1
      // set to use vertex shader multi_draw / enable gl_DrawID
    }, this.defaultAttributeValues = {
      color: [1, 1, 1],
      uv: [0, 0],
      uv1: [0, 0]
    }, this.index0AttributeName = void 0, this.uniformsNeedUpdate = !1, this.glslVersion = null, t !== void 0 && this.setValues(t);
  }
  copy(t) {
    return super.copy(t), this.fragmentShader = t.fragmentShader, this.vertexShader = t.vertexShader, this.uniforms = dr(t.uniforms), this.uniformsGroups = Sh(t.uniformsGroups), this.defines = Object.assign({}, t.defines), this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this.fog = t.fog, this.lights = t.lights, this.clipping = t.clipping, this.extensions = Object.assign({}, t.extensions), this.glslVersion = t.glslVersion, this;
  }
  toJSON(t) {
    const e = super.toJSON(t);
    e.glslVersion = this.glslVersion, e.uniforms = {};
    for (const r in this.uniforms) {
      const a = this.uniforms[r].value;
      a && a.isTexture ? e.uniforms[r] = {
        type: "t",
        value: a.toJSON(t).uuid
      } : a && a.isColor ? e.uniforms[r] = {
        type: "c",
        value: a.getHex()
      } : a && a.isVector2 ? e.uniforms[r] = {
        type: "v2",
        value: a.toArray()
      } : a && a.isVector3 ? e.uniforms[r] = {
        type: "v3",
        value: a.toArray()
      } : a && a.isVector4 ? e.uniforms[r] = {
        type: "v4",
        value: a.toArray()
      } : a && a.isMatrix3 ? e.uniforms[r] = {
        type: "m3",
        value: a.toArray()
      } : a && a.isMatrix4 ? e.uniforms[r] = {
        type: "m4",
        value: a.toArray()
      } : e.uniforms[r] = {
        value: a
      };
    }
    Object.keys(this.defines).length > 0 && (e.defines = this.defines), e.vertexShader = this.vertexShader, e.fragmentShader = this.fragmentShader, e.lights = this.lights, e.clipping = this.clipping;
    const n = {};
    for (const r in this.extensions)
      this.extensions[r] === !0 && (n[r] = !0);
    return Object.keys(n).length > 0 && (e.extensions = n), e;
  }
}
class Al extends We {
  /**
   * Constructs a new camera.
   */
  constructor() {
    super(), this.isCamera = !0, this.type = "Camera", this.matrixWorldInverse = new ge(), this.projectionMatrix = new ge(), this.projectionMatrixInverse = new ge(), this.coordinateSystem = Tn, this._reversedDepth = !1;
  }
  /**
   * The flag that indicates whether the camera uses a reversed depth buffer.
   *
   * @type {boolean}
   * @default false
   */
  get reversedDepth() {
    return this._reversedDepth;
  }
  copy(t, e) {
    return super.copy(t, e), this.matrixWorldInverse.copy(t.matrixWorldInverse), this.projectionMatrix.copy(t.projectionMatrix), this.projectionMatrixInverse.copy(t.projectionMatrixInverse), this.coordinateSystem = t.coordinateSystem, this;
  }
  /**
   * Returns a vector representing the ("look") direction of the 3D object in world space.
   *
   * This method is overwritten since cameras have a different forward vector compared to other
   * 3D objects. A camera looks down its local, negative z-axis by default.
   *
   * @param {Vector3} target - The target vector the result is stored to.
   * @return {Vector3} The 3D object's direction in world space.
   */
  getWorldDirection(t) {
    return super.getWorldDirection(t).negate();
  }
  updateMatrixWorld(t) {
    super.updateMatrixWorld(t), this.matrixWorldInverse.copy(this.matrixWorld).invert();
  }
  updateWorldMatrix(t, e) {
    super.updateWorldMatrix(t, e), this.matrixWorldInverse.copy(this.matrixWorld).invert();
  }
  clone() {
    return new this.constructor().copy(this);
  }
}
const Qn = /* @__PURE__ */ new W(), Mc = /* @__PURE__ */ new qt(), yc = /* @__PURE__ */ new qt();
class en extends Al {
  /**
   * Constructs a new perspective camera.
   *
   * @param {number} [fov=50] - The vertical field of view.
   * @param {number} [aspect=1] - The aspect ratio.
   * @param {number} [near=0.1] - The camera's near plane.
   * @param {number} [far=2000] - The camera's far plane.
   */
  constructor(t = 50, e = 1, n = 0.1, r = 2e3) {
    super(), this.isPerspectiveCamera = !0, this.type = "PerspectiveCamera", this.fov = t, this.zoom = 1, this.near = n, this.far = r, this.focus = 10, this.aspect = e, this.view = null, this.filmGauge = 35, this.filmOffset = 0, this.updateProjectionMatrix();
  }
  copy(t, e) {
    return super.copy(t, e), this.fov = t.fov, this.zoom = t.zoom, this.near = t.near, this.far = t.far, this.focus = t.focus, this.aspect = t.aspect, this.view = t.view === null ? null : Object.assign({}, t.view), this.filmGauge = t.filmGauge, this.filmOffset = t.filmOffset, this;
  }
  /**
   * Sets the FOV by focal length in respect to the current {@link PerspectiveCamera#filmGauge}.
   *
   * The default film gauge is 35, so that the focal length can be specified for
   * a 35mm (full frame) camera.
   *
   * @param {number} focalLength - Values for focal length and film gauge must have the same unit.
   */
  setFocalLength(t) {
    const e = 0.5 * this.getFilmHeight() / t;
    this.fov = To * 2 * Math.atan(e), this.updateProjectionMatrix();
  }
  /**
   * Returns the focal length from the current {@link PerspectiveCamera#fov} and
   * {@link PerspectiveCamera#filmGauge}.
   *
   * @return {number} The computed focal length.
   */
  getFocalLength() {
    const t = Math.tan(ea * 0.5 * this.fov);
    return 0.5 * this.getFilmHeight() / t;
  }
  /**
   * Returns the current vertical field of view angle in degrees considering {@link PerspectiveCamera#zoom}.
   *
   * @return {number} The effective FOV.
   */
  getEffectiveFOV() {
    return To * 2 * Math.atan(
      Math.tan(ea * 0.5 * this.fov) / this.zoom
    );
  }
  /**
   * Returns the width of the image on the film. If {@link PerspectiveCamera#aspect} is greater than or
   * equal to one (landscape format), the result equals {@link PerspectiveCamera#filmGauge}.
   *
   * @return {number} The film width.
   */
  getFilmWidth() {
    return this.filmGauge * Math.min(this.aspect, 1);
  }
  /**
   * Returns the height of the image on the film. If {@link PerspectiveCamera#aspect} is greater than or
   * equal to one (landscape format), the result equals {@link PerspectiveCamera#filmGauge}.
   *
   * @return {number} The film width.
   */
  getFilmHeight() {
    return this.filmGauge / Math.max(this.aspect, 1);
  }
  /**
   * Computes the 2D bounds of the camera's viewable rectangle at a given distance along the viewing direction.
   * Sets `minTarget` and `maxTarget` to the coordinates of the lower-left and upper-right corners of the view rectangle.
   *
   * @param {number} distance - The viewing distance.
   * @param {Vector2} minTarget - The lower-left corner of the view rectangle is written into this vector.
   * @param {Vector2} maxTarget - The upper-right corner of the view rectangle is written into this vector.
   */
  getViewBounds(t, e, n) {
    Qn.set(-1, -1, 0.5).applyMatrix4(this.projectionMatrixInverse), e.set(Qn.x, Qn.y).multiplyScalar(-t / Qn.z), Qn.set(1, 1, 0.5).applyMatrix4(this.projectionMatrixInverse), n.set(Qn.x, Qn.y).multiplyScalar(-t / Qn.z);
  }
  /**
   * Computes the width and height of the camera's viewable rectangle at a given distance along the viewing direction.
   *
   * @param {number} distance - The viewing distance.
   * @param {Vector2} target - The target vector that is used to store result where x is width and y is height.
   * @returns {Vector2} The view size.
   */
  getViewSize(t, e) {
    return this.getViewBounds(t, Mc, yc), e.subVectors(yc, Mc);
  }
  /**
   * Sets an offset in a larger frustum. This is useful for multi-window or
   * multi-monitor/multi-machine setups.
   *
   * For example, if you have 3x2 monitors and each monitor is 1920x1080 and
   * the monitors are in grid like this
   *```
   *   +---+---+---+
   *   | A | B | C |
   *   +---+---+---+
   *   | D | E | F |
   *   +---+---+---+
   *```
   * then for each monitor you would call it like this:
   *```js
   * const w = 1920;
   * const h = 1080;
   * const fullWidth = w * 3;
   * const fullHeight = h * 2;
   *
   * // --A--
   * camera.setViewOffset( fullWidth, fullHeight, w * 0, h * 0, w, h );
   * // --B--
   * camera.setViewOffset( fullWidth, fullHeight, w * 1, h * 0, w, h );
   * // --C--
   * camera.setViewOffset( fullWidth, fullHeight, w * 2, h * 0, w, h );
   * // --D--
   * camera.setViewOffset( fullWidth, fullHeight, w * 0, h * 1, w, h );
   * // --E--
   * camera.setViewOffset( fullWidth, fullHeight, w * 1, h * 1, w, h );
   * // --F--
   * camera.setViewOffset( fullWidth, fullHeight, w * 2, h * 1, w, h );
   * ```
   *
   * Note there is no reason monitors have to be the same size or in a grid.
   *
   * @param {number} fullWidth - The full width of multiview setup.
   * @param {number} fullHeight - The full height of multiview setup.
   * @param {number} x - The horizontal offset of the subcamera.
   * @param {number} y - The vertical offset of the subcamera.
   * @param {number} width - The width of subcamera.
   * @param {number} height - The height of subcamera.
   */
  setViewOffset(t, e, n, r, s, a) {
    this.aspect = t / e, this.view === null && (this.view = {
      enabled: !0,
      fullWidth: 1,
      fullHeight: 1,
      offsetX: 0,
      offsetY: 0,
      width: 1,
      height: 1
    }), this.view.enabled = !0, this.view.fullWidth = t, this.view.fullHeight = e, this.view.offsetX = n, this.view.offsetY = r, this.view.width = s, this.view.height = a, this.updateProjectionMatrix();
  }
  /**
   * Removes the view offset from the projection matrix.
   */
  clearViewOffset() {
    this.view !== null && (this.view.enabled = !1), this.updateProjectionMatrix();
  }
  /**
   * Updates the camera's projection matrix. Must be called after any change of
   * camera properties.
   */
  updateProjectionMatrix() {
    const t = this.near;
    let e = t * Math.tan(ea * 0.5 * this.fov) / this.zoom, n = 2 * e, r = this.aspect * n, s = -0.5 * r;
    const a = this.view;
    if (this.view !== null && this.view.enabled) {
      const c = a.fullWidth, l = a.fullHeight;
      s += a.offsetX * r / c, e -= a.offsetY * n / l, r *= a.width / c, n *= a.height / l;
    }
    const o = this.filmOffset;
    o !== 0 && (s += t * o / this.getFilmWidth()), this.projectionMatrix.makePerspective(s, s + r, e, e - n, t, this.far, this.coordinateSystem, this.reversedDepth), this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
  toJSON(t) {
    const e = super.toJSON(t);
    return e.object.fov = this.fov, e.object.zoom = this.zoom, e.object.near = this.near, e.object.far = this.far, e.object.focus = this.focus, e.object.aspect = this.aspect, this.view !== null && (e.object.view = Object.assign({}, this.view)), e.object.filmGauge = this.filmGauge, e.object.filmOffset = this.filmOffset, e;
  }
}
const Qi = -90, ji = 1;
class Ah extends We {
  /**
   * Constructs a new cube camera.
   *
   * @param {number} near - The camera's near plane.
   * @param {number} far - The camera's far plane.
   * @param {WebGLCubeRenderTarget} renderTarget - The cube render target.
   */
  constructor(t, e, n) {
    super(), this.type = "CubeCamera", this.renderTarget = n, this.coordinateSystem = null, this.activeMipmapLevel = 0;
    const r = new en(Qi, ji, t, e);
    r.layers = this.layers, this.add(r);
    const s = new en(Qi, ji, t, e);
    s.layers = this.layers, this.add(s);
    const a = new en(Qi, ji, t, e);
    a.layers = this.layers, this.add(a);
    const o = new en(Qi, ji, t, e);
    o.layers = this.layers, this.add(o);
    const c = new en(Qi, ji, t, e);
    c.layers = this.layers, this.add(c);
    const l = new en(Qi, ji, t, e);
    l.layers = this.layers, this.add(l);
  }
  /**
   * Must be called when the coordinate system of the cube camera is changed.
   */
  updateCoordinateSystem() {
    const t = this.coordinateSystem, e = this.children.concat(), [n, r, s, a, o, c] = e;
    for (const l of e) this.remove(l);
    if (t === Tn)
      n.up.set(0, 1, 0), n.lookAt(1, 0, 0), r.up.set(0, 1, 0), r.lookAt(-1, 0, 0), s.up.set(0, 0, -1), s.lookAt(0, 1, 0), a.up.set(0, 0, 1), a.lookAt(0, -1, 0), o.up.set(0, 1, 0), o.lookAt(0, 0, 1), c.up.set(0, 1, 0), c.lookAt(0, 0, -1);
    else if (t === ks)
      n.up.set(0, -1, 0), n.lookAt(-1, 0, 0), r.up.set(0, -1, 0), r.lookAt(1, 0, 0), s.up.set(0, 0, 1), s.lookAt(0, 1, 0), a.up.set(0, 0, -1), a.lookAt(0, -1, 0), o.up.set(0, -1, 0), o.lookAt(0, 0, 1), c.up.set(0, -1, 0), c.lookAt(0, 0, -1);
    else
      throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: " + t);
    for (const l of e)
      this.add(l), l.updateMatrixWorld();
  }
  /**
   * Calling this method will render the given scene with the given renderer
   * into the cube render target of the camera.
   *
   * @param {(Renderer|WebGLRenderer)} renderer - The renderer.
   * @param {Scene} scene - The scene to render.
   */
  update(t, e) {
    this.parent === null && this.updateMatrixWorld();
    const { renderTarget: n, activeMipmapLevel: r } = this;
    this.coordinateSystem !== t.coordinateSystem && (this.coordinateSystem = t.coordinateSystem, this.updateCoordinateSystem());
    const [s, a, o, c, l, u] = this.children, f = t.getRenderTarget(), d = t.getActiveCubeFace(), p = t.getActiveMipmapLevel(), _ = t.xr.enabled;
    t.xr.enabled = !1;
    const y = n.texture.generateMipmaps;
    n.texture.generateMipmaps = !1, t.setRenderTarget(n, 0, r), t.render(e, s), t.setRenderTarget(n, 1, r), t.render(e, a), t.setRenderTarget(n, 2, r), t.render(e, o), t.setRenderTarget(n, 3, r), t.render(e, c), t.setRenderTarget(n, 4, r), t.render(e, l), n.texture.generateMipmaps = y, t.setRenderTarget(n, 5, r), t.render(e, u), t.setRenderTarget(f, d, p), t.xr.enabled = _, n.texture.needsPMREMUpdate = !0;
  }
}
class wl extends Ue {
  /**
   * Constructs a new cube texture.
   *
   * @param {Array<Image>} [images=[]] - An array holding a image for each side of a cube.
   * @param {number} [mapping=CubeReflectionMapping] - The texture mapping.
   * @param {number} [wrapS=ClampToEdgeWrapping] - The wrapS value.
   * @param {number} [wrapT=ClampToEdgeWrapping] - The wrapT value.
   * @param {number} [magFilter=LinearFilter] - The mag filter value.
   * @param {number} [minFilter=LinearMipmapLinearFilter] - The min filter value.
   * @param {number} [format=RGBAFormat] - The texture format.
   * @param {number} [type=UnsignedByteType] - The texture type.
   * @param {number} [anisotropy=Texture.DEFAULT_ANISOTROPY] - The anisotropy value.
   * @param {string} [colorSpace=NoColorSpace] - The color space value.
   */
  constructor(t = [], e = ur, n, r, s, a, o, c, l, u) {
    super(t, e, n, r, s, a, o, c, l, u), this.isCubeTexture = !0, this.flipY = !1;
  }
  /**
   * Alias for {@link CubeTexture#image}.
   *
   * @type {Array<Image>}
   */
  get images() {
    return this.image;
  }
  set images(t) {
    this.image = t;
  }
}
class wh extends Di {
  /**
   * Constructs a new cube render target.
   *
   * @param {number} [size=1] - The size of the render target.
   * @param {RenderTarget~Options} [options] - The configuration object.
   */
  constructor(t = 1, e = {}) {
    super(t, t, e), this.isWebGLCubeRenderTarget = !0;
    const n = { width: t, height: t, depth: 1 }, r = [n, n, n, n, n, n];
    this.texture = new wl(r), this._setTextureOptions(e), this.texture.isRenderTargetTexture = !0;
  }
  /**
   * Converts the given equirectangular texture to a cube map.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   * @param {Texture} texture - The equirectangular texture.
   * @return {WebGLCubeRenderTarget} A reference to this cube render target.
   */
  fromEquirectangularTexture(t, e) {
    this.texture.type = e.type, this.texture.colorSpace = e.colorSpace, this.texture.generateMipmaps = e.generateMipmaps, this.texture.minFilter = e.minFilter, this.texture.magFilter = e.magFilter;
    const n = {
      uniforms: {
        tEquirect: { value: null }
      },
      vertexShader: (
        /* glsl */
        `

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`
      ),
      fragmentShader: (
        /* glsl */
        `

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`
      )
    }, r = new is(5, 5, 5), s = new sn({
      name: "CubemapFromEquirect",
      uniforms: dr(n.uniforms),
      vertexShader: n.vertexShader,
      fragmentShader: n.fragmentShader,
      side: Ve,
      blending: ai
    });
    s.uniforms.tEquirect.value = e;
    const a = new Se(r, s), o = e.minFilter;
    return e.minFilter === Ci && (e.minFilter = En), new Ah(1, 10, this).update(t, a), e.minFilter = o, a.geometry.dispose(), a.material.dispose(), this;
  }
  /**
   * Clears this cube render target.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   * @param {boolean} [color=true] - Whether the color buffer should be cleared or not.
   * @param {boolean} [depth=true] - Whether the depth buffer should be cleared or not.
   * @param {boolean} [stencil=true] - Whether the stencil buffer should be cleared or not.
   */
  clear(t, e = !0, n = !0, r = !0) {
    const s = t.getRenderTarget();
    for (let a = 0; a < 6; a++)
      t.setRenderTarget(this, a), t.clear(e, n, r);
    t.setRenderTarget(s);
  }
}
class Pi extends We {
  constructor() {
    super(), this.isGroup = !0, this.type = "Group";
  }
}
const Rh = { type: "move" };
class Ea {
  /**
   * Constructs a new XR controller.
   */
  constructor() {
    this._targetRay = null, this._grip = null, this._hand = null;
  }
  /**
   * Returns a group representing the hand space of the XR controller.
   *
   * @return {Group} A group representing the hand space of the XR controller.
   */
  getHandSpace() {
    return this._hand === null && (this._hand = new Pi(), this._hand.matrixAutoUpdate = !1, this._hand.visible = !1, this._hand.joints = {}, this._hand.inputState = { pinching: !1 }), this._hand;
  }
  /**
   * Returns a group representing the target ray space of the XR controller.
   *
   * @return {Group} A group representing the target ray space of the XR controller.
   */
  getTargetRaySpace() {
    return this._targetRay === null && (this._targetRay = new Pi(), this._targetRay.matrixAutoUpdate = !1, this._targetRay.visible = !1, this._targetRay.hasLinearVelocity = !1, this._targetRay.linearVelocity = new W(), this._targetRay.hasAngularVelocity = !1, this._targetRay.angularVelocity = new W()), this._targetRay;
  }
  /**
   * Returns a group representing the grip space of the XR controller.
   *
   * @return {Group} A group representing the grip space of the XR controller.
   */
  getGripSpace() {
    return this._grip === null && (this._grip = new Pi(), this._grip.matrixAutoUpdate = !1, this._grip.visible = !1, this._grip.hasLinearVelocity = !1, this._grip.linearVelocity = new W(), this._grip.hasAngularVelocity = !1, this._grip.angularVelocity = new W()), this._grip;
  }
  /**
   * Dispatches the given event to the groups representing
   * the different coordinate spaces of the XR controller.
   *
   * @param {Object} event - The event to dispatch.
   * @return {WebXRController} A reference to this instance.
   */
  dispatchEvent(t) {
    return this._targetRay !== null && this._targetRay.dispatchEvent(t), this._grip !== null && this._grip.dispatchEvent(t), this._hand !== null && this._hand.dispatchEvent(t), this;
  }
  /**
   * Connects the controller with the given XR input source.
   *
   * @param {XRInputSource} inputSource - The input source.
   * @return {WebXRController} A reference to this instance.
   */
  connect(t) {
    if (t && t.hand) {
      const e = this._hand;
      if (e)
        for (const n of t.hand.values())
          this._getHandJoint(e, n);
    }
    return this.dispatchEvent({ type: "connected", data: t }), this;
  }
  /**
   * Disconnects the controller from the given XR input source.
   *
   * @param {XRInputSource} inputSource - The input source.
   * @return {WebXRController} A reference to this instance.
   */
  disconnect(t) {
    return this.dispatchEvent({ type: "disconnected", data: t }), this._targetRay !== null && (this._targetRay.visible = !1), this._grip !== null && (this._grip.visible = !1), this._hand !== null && (this._hand.visible = !1), this;
  }
  /**
   * Updates the controller with the given input source, XR frame and reference space.
   * This updates the transformations of the groups that represent the different
   * coordinate systems of the controller.
   *
   * @param {XRInputSource} inputSource - The input source.
   * @param {XRFrame} frame - The XR frame.
   * @param {XRReferenceSpace} referenceSpace - The reference space.
   * @return {WebXRController} A reference to this instance.
   */
  update(t, e, n) {
    let r = null, s = null, a = null;
    const o = this._targetRay, c = this._grip, l = this._hand;
    if (t && e.session.visibilityState !== "visible-blurred") {
      if (l && t.hand) {
        a = !0;
        for (const y of t.hand.values()) {
          const g = e.getJointPose(y, n), m = this._getHandJoint(l, y);
          g !== null && (m.matrix.fromArray(g.transform.matrix), m.matrix.decompose(m.position, m.rotation, m.scale), m.matrixWorldNeedsUpdate = !0, m.jointRadius = g.radius), m.visible = g !== null;
        }
        const u = l.joints["index-finger-tip"], f = l.joints["thumb-tip"], d = u.position.distanceTo(f.position), p = 0.02, _ = 5e-3;
        l.inputState.pinching && d > p + _ ? (l.inputState.pinching = !1, this.dispatchEvent({
          type: "pinchend",
          handedness: t.handedness,
          target: this
        })) : !l.inputState.pinching && d <= p - _ && (l.inputState.pinching = !0, this.dispatchEvent({
          type: "pinchstart",
          handedness: t.handedness,
          target: this
        }));
      } else
        c !== null && t.gripSpace && (s = e.getPose(t.gripSpace, n), s !== null && (c.matrix.fromArray(s.transform.matrix), c.matrix.decompose(c.position, c.rotation, c.scale), c.matrixWorldNeedsUpdate = !0, s.linearVelocity ? (c.hasLinearVelocity = !0, c.linearVelocity.copy(s.linearVelocity)) : c.hasLinearVelocity = !1, s.angularVelocity ? (c.hasAngularVelocity = !0, c.angularVelocity.copy(s.angularVelocity)) : c.hasAngularVelocity = !1));
      o !== null && (r = e.getPose(t.targetRaySpace, n), r === null && s !== null && (r = s), r !== null && (o.matrix.fromArray(r.transform.matrix), o.matrix.decompose(o.position, o.rotation, o.scale), o.matrixWorldNeedsUpdate = !0, r.linearVelocity ? (o.hasLinearVelocity = !0, o.linearVelocity.copy(r.linearVelocity)) : o.hasLinearVelocity = !1, r.angularVelocity ? (o.hasAngularVelocity = !0, o.angularVelocity.copy(r.angularVelocity)) : o.hasAngularVelocity = !1, this.dispatchEvent(Rh)));
    }
    return o !== null && (o.visible = r !== null), c !== null && (c.visible = s !== null), l !== null && (l.visible = a !== null), this;
  }
  /**
   * Returns a group representing the hand joint for the given input joint.
   *
   * @private
   * @param {Group} hand - The group representing the hand space.
   * @param {XRJointSpace} inputjoint - The hand joint data.
   * @return {Group} A group representing the hand joint for the given input joint.
   */
  _getHandJoint(t, e) {
    if (t.joints[e.jointName] === void 0) {
      const n = new Pi();
      n.matrixAutoUpdate = !1, n.visible = !1, t.joints[e.jointName] = n, t.add(n);
    }
    return t.joints[e.jointName];
  }
}
class Ch extends We {
  /**
   * Constructs a new scene.
   */
  constructor() {
    super(), this.isScene = !0, this.type = "Scene", this.background = null, this.environment = null, this.fog = null, this.backgroundBlurriness = 0, this.backgroundIntensity = 1, this.backgroundRotation = new Vn(), this.environmentIntensity = 1, this.environmentRotation = new Vn(), this.overrideMaterial = null, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
  }
  copy(t, e) {
    return super.copy(t, e), t.background !== null && (this.background = t.background.clone()), t.environment !== null && (this.environment = t.environment.clone()), t.fog !== null && (this.fog = t.fog.clone()), this.backgroundBlurriness = t.backgroundBlurriness, this.backgroundIntensity = t.backgroundIntensity, this.backgroundRotation.copy(t.backgroundRotation), this.environmentIntensity = t.environmentIntensity, this.environmentRotation.copy(t.environmentRotation), t.overrideMaterial !== null && (this.overrideMaterial = t.overrideMaterial.clone()), this.matrixAutoUpdate = t.matrixAutoUpdate, this;
  }
  toJSON(t) {
    const e = super.toJSON(t);
    return this.fog !== null && (e.object.fog = this.fog.toJSON()), this.backgroundBlurriness > 0 && (e.object.backgroundBlurriness = this.backgroundBlurriness), this.backgroundIntensity !== 1 && (e.object.backgroundIntensity = this.backgroundIntensity), e.object.backgroundRotation = this.backgroundRotation.toArray(), this.environmentIntensity !== 1 && (e.object.environmentIntensity = this.environmentIntensity), e.object.environmentRotation = this.environmentRotation.toArray(), e;
  }
}
class Ph extends Ue {
  /**
   * Constructs a new data texture.
   *
   * @param {?TypedArray} [data=null] - The buffer data.
   * @param {number} [width=1] - The width of the texture.
   * @param {number} [height=1] - The height of the texture.
   * @param {number} [format=RGBAFormat] - The texture format.
   * @param {number} [type=UnsignedByteType] - The texture type.
   * @param {number} [mapping=Texture.DEFAULT_MAPPING] - The texture mapping.
   * @param {number} [wrapS=ClampToEdgeWrapping] - The wrapS value.
   * @param {number} [wrapT=ClampToEdgeWrapping] - The wrapT value.
   * @param {number} [magFilter=NearestFilter] - The mag filter value.
   * @param {number} [minFilter=NearestFilter] - The min filter value.
   * @param {number} [anisotropy=Texture.DEFAULT_ANISOTROPY] - The anisotropy value.
   * @param {string} [colorSpace=NoColorSpace] - The color space.
   */
  constructor(t = null, e = 1, n = 1, r, s, a, o, c, l = Ze, u = Ze, f, d) {
    super(null, a, o, c, l, u, r, s, f, d), this.isDataTexture = !0, this.image = { data: t, width: e, height: n }, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1;
  }
}
class Sc extends rn {
  /**
   * Constructs a new instanced buffer attribute.
   *
   * @param {TypedArray} array - The array holding the attribute data.
   * @param {number} itemSize - The item size.
   * @param {boolean} [normalized=false] - Whether the data are normalized or not.
   * @param {number} [meshPerAttribute=1] - How often a value of this buffer attribute should be repeated.
   */
  constructor(t, e, n, r = 1) {
    super(t, e, n), this.isInstancedBufferAttribute = !0, this.meshPerAttribute = r;
  }
  copy(t) {
    return super.copy(t), this.meshPerAttribute = t.meshPerAttribute, this;
  }
  toJSON() {
    const t = super.toJSON();
    return t.meshPerAttribute = this.meshPerAttribute, t.isInstancedBufferAttribute = !0, t;
  }
}
const tr = /* @__PURE__ */ new ge(), Ec = /* @__PURE__ */ new ge(), Es = [], bc = /* @__PURE__ */ new Fi(), Lh = /* @__PURE__ */ new ge(), Pr = /* @__PURE__ */ new Se(), Lr = /* @__PURE__ */ new ns();
class Dh extends Se {
  /**
   * Constructs a new instanced mesh.
   *
   * @param {BufferGeometry} [geometry] - The mesh geometry.
   * @param {Material|Array<Material>} [material] - The mesh material.
   * @param {number} count - The number of instances.
   */
  constructor(t, e, n) {
    super(t, e), this.isInstancedMesh = !0, this.instanceMatrix = new Sc(new Float32Array(n * 16), 16), this.instanceColor = null, this.morphTexture = null, this.count = n, this.boundingBox = null, this.boundingSphere = null;
    for (let r = 0; r < n; r++)
      this.setMatrixAt(r, Lh);
  }
  /**
   * Computes the bounding box of the instanced mesh, and updates {@link InstancedMesh#boundingBox}.
   * The bounding box is not automatically computed by the engine; this method must be called by your app.
   * You may need to recompute the bounding box if an instance is transformed via {@link InstancedMesh#setMatrixAt}.
   */
  computeBoundingBox() {
    const t = this.geometry, e = this.count;
    this.boundingBox === null && (this.boundingBox = new Fi()), t.boundingBox === null && t.computeBoundingBox(), this.boundingBox.makeEmpty();
    for (let n = 0; n < e; n++)
      this.getMatrixAt(n, tr), bc.copy(t.boundingBox).applyMatrix4(tr), this.boundingBox.union(bc);
  }
  /**
   * Computes the bounding sphere of the instanced mesh, and updates {@link InstancedMesh#boundingSphere}
   * The engine automatically computes the bounding sphere when it is needed, e.g., for ray casting or view frustum culling.
   * You may need to recompute the bounding sphere if an instance is transformed via {@link InstancedMesh#setMatrixAt}.
   */
  computeBoundingSphere() {
    const t = this.geometry, e = this.count;
    this.boundingSphere === null && (this.boundingSphere = new ns()), t.boundingSphere === null && t.computeBoundingSphere(), this.boundingSphere.makeEmpty();
    for (let n = 0; n < e; n++)
      this.getMatrixAt(n, tr), Lr.copy(t.boundingSphere).applyMatrix4(tr), this.boundingSphere.union(Lr);
  }
  copy(t, e) {
    return super.copy(t, e), this.instanceMatrix.copy(t.instanceMatrix), t.morphTexture !== null && (this.morphTexture = t.morphTexture.clone()), t.instanceColor !== null && (this.instanceColor = t.instanceColor.clone()), this.count = t.count, t.boundingBox !== null && (this.boundingBox = t.boundingBox.clone()), t.boundingSphere !== null && (this.boundingSphere = t.boundingSphere.clone()), this;
  }
  /**
   * Gets the color of the defined instance.
   *
   * @param {number} index - The instance index.
   * @param {Color} color - The target object that is used to store the method's result.
   */
  getColorAt(t, e) {
    e.fromArray(this.instanceColor.array, t * 3);
  }
  /**
   * Gets the local transformation matrix of the defined instance.
   *
   * @param {number} index - The instance index.
   * @param {Matrix4} matrix - The target object that is used to store the method's result.
   */
  getMatrixAt(t, e) {
    e.fromArray(this.instanceMatrix.array, t * 16);
  }
  /**
   * Gets the morph target weights of the defined instance.
   *
   * @param {number} index - The instance index.
   * @param {Mesh} object - The target object that is used to store the method's result.
   */
  getMorphAt(t, e) {
    const n = e.morphTargetInfluences, r = this.morphTexture.source.data.data, s = n.length + 1, a = t * s + 1;
    for (let o = 0; o < n.length; o++)
      n[o] = r[a + o];
  }
  raycast(t, e) {
    const n = this.matrixWorld, r = this.count;
    if (Pr.geometry = this.geometry, Pr.material = this.material, Pr.material !== void 0 && (this.boundingSphere === null && this.computeBoundingSphere(), Lr.copy(this.boundingSphere), Lr.applyMatrix4(n), t.ray.intersectsSphere(Lr) !== !1))
      for (let s = 0; s < r; s++) {
        this.getMatrixAt(s, tr), Ec.multiplyMatrices(n, tr), Pr.matrixWorld = Ec, Pr.raycast(t, Es);
        for (let a = 0, o = Es.length; a < o; a++) {
          const c = Es[a];
          c.instanceId = s, c.object = this, e.push(c);
        }
        Es.length = 0;
      }
  }
  /**
   * Sets the given color to the defined instance. Make sure you set the `needsUpdate` flag of
   * {@link InstancedMesh#instanceColor} to `true` after updating all the colors.
   *
   * @param {number} index - The instance index.
   * @param {Color} color - The instance color.
   */
  setColorAt(t, e) {
    this.instanceColor === null && (this.instanceColor = new Sc(new Float32Array(this.instanceMatrix.count * 3).fill(1), 3)), e.toArray(this.instanceColor.array, t * 3);
  }
  /**
   * Sets the given local transformation matrix to the defined instance. Make sure you set the `needsUpdate` flag of
   * {@link InstancedMesh#instanceMatrix} to `true` after updating all the colors.
   *
   * @param {number} index - The instance index.
   * @param {Matrix4} matrix - The local transformation.
   */
  setMatrixAt(t, e) {
    e.toArray(this.instanceMatrix.array, t * 16);
  }
  /**
   * Sets the morph target weights to the defined instance. Make sure you set the `needsUpdate` flag of
   * {@link InstancedMesh#morphTexture} to `true` after updating all the influences.
   *
   * @param {number} index - The instance index.
   * @param {Mesh} object -  A mesh which `morphTargetInfluences` property containing the morph target weights
   * of a single instance.
   */
  setMorphAt(t, e) {
    const n = e.morphTargetInfluences, r = n.length + 1;
    this.morphTexture === null && (this.morphTexture = new Ph(new Float32Array(r * this.count), r, this.count, Oo, bn));
    const s = this.morphTexture.source.data.data;
    let a = 0;
    for (let l = 0; l < n.length; l++)
      a += n[l];
    const o = this.geometry.morphTargetsRelative ? 1 : 1 - a, c = r * t;
    s[c] = o, s.set(n, c + 1);
  }
  updateMorphTargets() {
  }
  /**
   * Frees the GPU-related resources allocated by this instance. Call this
   * method whenever this instance is no longer used in your app.
   */
  dispose() {
    this.dispatchEvent({ type: "dispose" }), this.morphTexture !== null && (this.morphTexture.dispose(), this.morphTexture = null);
  }
}
const ba = /* @__PURE__ */ new W(), Ih = /* @__PURE__ */ new W(), Uh = /* @__PURE__ */ new Kt();
class Ei {
  /**
   * Constructs a new plane.
   *
   * @param {Vector3} [normal=(1,0,0)] - A unit length vector defining the normal of the plane.
   * @param {number} [constant=0] - The signed distance from the origin to the plane.
   */
  constructor(t = new W(1, 0, 0), e = 0) {
    this.isPlane = !0, this.normal = t, this.constant = e;
  }
  /**
   * Sets the plane components by copying the given values.
   *
   * @param {Vector3} normal - The normal.
   * @param {number} constant - The constant.
   * @return {Plane} A reference to this plane.
   */
  set(t, e) {
    return this.normal.copy(t), this.constant = e, this;
  }
  /**
   * Sets the plane components by defining `x`, `y`, `z` as the
   * plane normal and `w` as the constant.
   *
   * @param {number} x - The value for the normal's x component.
   * @param {number} y - The value for the normal's y component.
   * @param {number} z - The value for the normal's z component.
   * @param {number} w - The constant value.
   * @return {Plane} A reference to this plane.
   */
  setComponents(t, e, n, r) {
    return this.normal.set(t, e, n), this.constant = r, this;
  }
  /**
   * Sets the plane from the given normal and coplanar point (that is a point
   * that lies onto the plane).
   *
   * @param {Vector3} normal - The normal.
   * @param {Vector3} point - A coplanar point.
   * @return {Plane} A reference to this plane.
   */
  setFromNormalAndCoplanarPoint(t, e) {
    return this.normal.copy(t), this.constant = -e.dot(this.normal), this;
  }
  /**
   * Sets the plane from three coplanar points. The winding order is
   * assumed to be counter-clockwise, and determines the direction of
   * the plane normal.
   *
   * @param {Vector3} a - The first coplanar point.
   * @param {Vector3} b - The second coplanar point.
   * @param {Vector3} c - The third coplanar point.
   * @return {Plane} A reference to this plane.
   */
  setFromCoplanarPoints(t, e, n) {
    const r = ba.subVectors(n, e).cross(Ih.subVectors(t, e)).normalize();
    return this.setFromNormalAndCoplanarPoint(r, t), this;
  }
  /**
   * Copies the values of the given plane to this instance.
   *
   * @param {Plane} plane - The plane to copy.
   * @return {Plane} A reference to this plane.
   */
  copy(t) {
    return this.normal.copy(t.normal), this.constant = t.constant, this;
  }
  /**
   * Normalizes the plane normal and adjusts the constant accordingly.
   *
   * @return {Plane} A reference to this plane.
   */
  normalize() {
    const t = 1 / this.normal.length();
    return this.normal.multiplyScalar(t), this.constant *= t, this;
  }
  /**
   * Negates both the plane normal and the constant.
   *
   * @return {Plane} A reference to this plane.
   */
  negate() {
    return this.constant *= -1, this.normal.negate(), this;
  }
  /**
   * Returns the signed distance from the given point to this plane.
   *
   * @param {Vector3} point - The point to compute the distance for.
   * @return {number} The signed distance.
   */
  distanceToPoint(t) {
    return this.normal.dot(t) + this.constant;
  }
  /**
   * Returns the signed distance from the given sphere to this plane.
   *
   * @param {Sphere} sphere - The sphere to compute the distance for.
   * @return {number} The signed distance.
   */
  distanceToSphere(t) {
    return this.distanceToPoint(t.center) - t.radius;
  }
  /**
   * Projects a the given point onto the plane.
   *
   * @param {Vector3} point - The point to project.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} The projected point on the plane.
   */
  projectPoint(t, e) {
    return e.copy(t).addScaledVector(this.normal, -this.distanceToPoint(t));
  }
  /**
   * Returns the intersection point of the passed line and the plane. Returns
   * `null` if the line does not intersect. Returns the line's starting point if
   * the line is coplanar with the plane.
   *
   * @param {Line3} line - The line to compute the intersection for.
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {?Vector3} The intersection point.
   */
  intersectLine(t, e) {
    const n = t.delta(ba), r = this.normal.dot(n);
    if (r === 0)
      return this.distanceToPoint(t.start) === 0 ? e.copy(t.start) : null;
    const s = -(t.start.dot(this.normal) + this.constant) / r;
    return s < 0 || s > 1 ? null : e.copy(t.start).addScaledVector(n, s);
  }
  /**
   * Returns `true` if the given line segment intersects with (passes through) the plane.
   *
   * @param {Line3} line - The line to test.
   * @return {boolean} Whether the given line segment intersects with the plane or not.
   */
  intersectsLine(t) {
    const e = this.distanceToPoint(t.start), n = this.distanceToPoint(t.end);
    return e < 0 && n > 0 || n < 0 && e > 0;
  }
  /**
   * Returns `true` if the given bounding box intersects with the plane.
   *
   * @param {Box3} box - The bounding box to test.
   * @return {boolean} Whether the given bounding box intersects with the plane or not.
   */
  intersectsBox(t) {
    return t.intersectsPlane(this);
  }
  /**
   * Returns `true` if the given bounding sphere intersects with the plane.
   *
   * @param {Sphere} sphere - The bounding sphere to test.
   * @return {boolean} Whether the given bounding sphere intersects with the plane or not.
   */
  intersectsSphere(t) {
    return t.intersectsPlane(this);
  }
  /**
   * Returns a coplanar vector to the plane, by calculating the
   * projection of the normal at the origin onto the plane.
   *
   * @param {Vector3} target - The target vector that is used to store the method's result.
   * @return {Vector3} The coplanar point.
   */
  coplanarPoint(t) {
    return t.copy(this.normal).multiplyScalar(-this.constant);
  }
  /**
   * Apply a 4x4 matrix to the plane. The matrix must be an affine, homogeneous transform.
   *
   * The optional normal matrix can be pre-computed like so:
   * ```js
   * const optionalNormalMatrix = new THREE.Matrix3().getNormalMatrix( matrix );
   * ```
   *
   * @param {Matrix4} matrix - The transformation matrix.
   * @param {Matrix4} [optionalNormalMatrix] - A pre-computed normal matrix.
   * @return {Plane} A reference to this plane.
   */
  applyMatrix4(t, e) {
    const n = e || Uh.getNormalMatrix(t), r = this.coplanarPoint(ba).applyMatrix4(t), s = this.normal.applyMatrix3(n).normalize();
    return this.constant = -r.dot(s), this;
  }
  /**
   * Translates the plane by the distance defined by the given offset vector.
   * Note that this only affects the plane constant and will not affect the normal vector.
   *
   * @param {Vector3} offset - The offset vector.
   * @return {Plane} A reference to this plane.
   */
  translate(t) {
    return this.constant -= t.dot(this.normal), this;
  }
  /**
   * Returns `true` if this plane is equal with the given one.
   *
   * @param {Plane} plane - The plane to test for equality.
   * @return {boolean} Whether this plane is equal with the given one.
   */
  equals(t) {
    return t.normal.equals(this.normal) && t.constant === this.constant;
  }
  /**
   * Returns a new plane with copied values from this instance.
   *
   * @return {Plane} A clone of this instance.
   */
  clone() {
    return new this.constructor().copy(this);
  }
}
const xi = /* @__PURE__ */ new ns(), Nh = /* @__PURE__ */ new qt(0.5, 0.5), bs = /* @__PURE__ */ new W();
class Rl {
  /**
   * Constructs a new frustum.
   *
   * @param {Plane} [p0] - The first plane that encloses the frustum.
   * @param {Plane} [p1] - The second plane that encloses the frustum.
   * @param {Plane} [p2] - The third plane that encloses the frustum.
   * @param {Plane} [p3] - The fourth plane that encloses the frustum.
   * @param {Plane} [p4] - The fifth plane that encloses the frustum.
   * @param {Plane} [p5] - The sixth plane that encloses the frustum.
   */
  constructor(t = new Ei(), e = new Ei(), n = new Ei(), r = new Ei(), s = new Ei(), a = new Ei()) {
    this.planes = [t, e, n, r, s, a];
  }
  /**
   * Sets the frustum planes by copying the given planes.
   *
   * @param {Plane} [p0] - The first plane that encloses the frustum.
   * @param {Plane} [p1] - The second plane that encloses the frustum.
   * @param {Plane} [p2] - The third plane that encloses the frustum.
   * @param {Plane} [p3] - The fourth plane that encloses the frustum.
   * @param {Plane} [p4] - The fifth plane that encloses the frustum.
   * @param {Plane} [p5] - The sixth plane that encloses the frustum.
   * @return {Frustum} A reference to this frustum.
   */
  set(t, e, n, r, s, a) {
    const o = this.planes;
    return o[0].copy(t), o[1].copy(e), o[2].copy(n), o[3].copy(r), o[4].copy(s), o[5].copy(a), this;
  }
  /**
   * Copies the values of the given frustum to this instance.
   *
   * @param {Frustum} frustum - The frustum to copy.
   * @return {Frustum} A reference to this frustum.
   */
  copy(t) {
    const e = this.planes;
    for (let n = 0; n < 6; n++)
      e[n].copy(t.planes[n]);
    return this;
  }
  /**
   * Sets the frustum planes from the given projection matrix.
   *
   * @param {Matrix4} m - The projection matrix.
   * @param {(WebGLCoordinateSystem|WebGPUCoordinateSystem)} coordinateSystem - The coordinate system.
   * @param {boolean} [reversedDepth=false] - Whether to use a reversed depth.
   * @return {Frustum} A reference to this frustum.
   */
  setFromProjectionMatrix(t, e = Tn, n = !1) {
    const r = this.planes, s = t.elements, a = s[0], o = s[1], c = s[2], l = s[3], u = s[4], f = s[5], d = s[6], p = s[7], _ = s[8], y = s[9], g = s[10], m = s[11], b = s[12], T = s[13], E = s[14], h = s[15];
    if (r[0].setComponents(l - a, p - u, m - _, h - b).normalize(), r[1].setComponents(l + a, p + u, m + _, h + b).normalize(), r[2].setComponents(l + o, p + f, m + y, h + T).normalize(), r[3].setComponents(l - o, p - f, m - y, h - T).normalize(), n)
      r[4].setComponents(c, d, g, E).normalize(), r[5].setComponents(l - c, p - d, m - g, h - E).normalize();
    else if (r[4].setComponents(l - c, p - d, m - g, h - E).normalize(), e === Tn)
      r[5].setComponents(l + c, p + d, m + g, h + E).normalize();
    else if (e === ks)
      r[5].setComponents(c, d, g, E).normalize();
    else
      throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: " + e);
    return this;
  }
  /**
   * Returns `true` if the 3D object's bounding sphere is intersecting this frustum.
   *
   * Note that the 3D object must have a geometry so that the bounding sphere can be calculated.
   *
   * @param {Object3D} object - The 3D object to test.
   * @return {boolean} Whether the 3D object's bounding sphere is intersecting this frustum or not.
   */
  intersectsObject(t) {
    if (t.boundingSphere !== void 0)
      t.boundingSphere === null && t.computeBoundingSphere(), xi.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);
    else {
      const e = t.geometry;
      e.boundingSphere === null && e.computeBoundingSphere(), xi.copy(e.boundingSphere).applyMatrix4(t.matrixWorld);
    }
    return this.intersectsSphere(xi);
  }
  /**
   * Returns `true` if the given sprite is intersecting this frustum.
   *
   * @param {Sprite} sprite - The sprite to test.
   * @return {boolean} Whether the sprite is intersecting this frustum or not.
   */
  intersectsSprite(t) {
    xi.center.set(0, 0, 0);
    const e = Nh.distanceTo(t.center);
    return xi.radius = 0.7071067811865476 + e, xi.applyMatrix4(t.matrixWorld), this.intersectsSphere(xi);
  }
  /**
   * Returns `true` if the given bounding sphere is intersecting this frustum.
   *
   * @param {Sphere} sphere - The bounding sphere to test.
   * @return {boolean} Whether the bounding sphere is intersecting this frustum or not.
   */
  intersectsSphere(t) {
    const e = this.planes, n = t.center, r = -t.radius;
    for (let s = 0; s < 6; s++)
      if (e[s].distanceToPoint(n) < r)
        return !1;
    return !0;
  }
  /**
   * Returns `true` if the given bounding box is intersecting this frustum.
   *
   * @param {Box3} box - The bounding box to test.
   * @return {boolean} Whether the bounding box is intersecting this frustum or not.
   */
  intersectsBox(t) {
    const e = this.planes;
    for (let n = 0; n < 6; n++) {
      const r = e[n];
      if (bs.x = r.normal.x > 0 ? t.max.x : t.min.x, bs.y = r.normal.y > 0 ? t.max.y : t.min.y, bs.z = r.normal.z > 0 ? t.max.z : t.min.z, r.distanceToPoint(bs) < 0)
        return !1;
    }
    return !0;
  }
  /**
   * Returns `true` if the given point lies within the frustum.
   *
   * @param {Vector3} point - The point to test.
   * @return {boolean} Whether the point lies within this frustum or not.
   */
  containsPoint(t) {
    const e = this.planes;
    for (let n = 0; n < 6; n++)
      if (e[n].distanceToPoint(t) < 0)
        return !1;
    return !0;
  }
  /**
   * Returns a new frustum with copied values from this instance.
   *
   * @return {Frustum} A clone of this instance.
   */
  clone() {
    return new this.constructor().copy(this);
  }
}
class Cl extends Ue {
  /**
   * Constructs a new texture.
   *
   * @param {HTMLCanvasElement} [canvas] - The HTML canvas element.
   * @param {number} [mapping=Texture.DEFAULT_MAPPING] - The texture mapping.
   * @param {number} [wrapS=ClampToEdgeWrapping] - The wrapS value.
   * @param {number} [wrapT=ClampToEdgeWrapping] - The wrapT value.
   * @param {number} [magFilter=LinearFilter] - The mag filter value.
   * @param {number} [minFilter=LinearMipmapLinearFilter] - The min filter value.
   * @param {number} [format=RGBAFormat] - The texture format.
   * @param {number} [type=UnsignedByteType] - The texture type.
   * @param {number} [anisotropy=Texture.DEFAULT_ANISOTROPY] - The anisotropy value.
   */
  constructor(t, e, n, r, s, a, o, c, l) {
    super(t, e, n, r, s, a, o, c, l), this.isCanvasTexture = !0, this.needsUpdate = !0;
  }
}
class Pl extends Ue {
  /**
   * Constructs a new depth texture.
   *
   * @param {number} width - The width of the texture.
   * @param {number} height - The height of the texture.
   * @param {number} [type=UnsignedIntType] - The texture type.
   * @param {number} [mapping=Texture.DEFAULT_MAPPING] - The texture mapping.
   * @param {number} [wrapS=ClampToEdgeWrapping] - The wrapS value.
   * @param {number} [wrapT=ClampToEdgeWrapping] - The wrapT value.
   * @param {number} [magFilter=LinearFilter] - The mag filter value.
   * @param {number} [minFilter=LinearFilter] - The min filter value.
   * @param {number} [anisotropy=Texture.DEFAULT_ANISOTROPY] - The anisotropy value.
   * @param {number} [format=DepthFormat] - The texture format.
   * @param {number} [depth=1] - The depth of the texture.
   */
  constructor(t, e, n = Li, r, s, a, o = Ze, c = Ze, l, u = Wr, f = 1) {
    if (u !== Wr && u !== Xr)
      throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");
    const d = { width: t, height: e, depth: f };
    super(d, r, s, a, o, c, u, n, l), this.isDepthTexture = !0, this.flipY = !1, this.generateMipmaps = !1, this.compareFunction = null;
  }
  copy(t) {
    return super.copy(t), this.source = new Ho(Object.assign({}, t.image)), this.compareFunction = t.compareFunction, this;
  }
  toJSON(t) {
    const e = super.toJSON(t);
    return this.compareFunction !== null && (e.compareFunction = this.compareFunction), e;
  }
}
class Ll extends Ue {
  /**
   * Creates a new raw texture.
   *
   * @param {?(WebGLTexture|GPUTexture)} [sourceTexture=null] - The external texture.
   */
  constructor(t = null) {
    super(), this.sourceTexture = t, this.isExternalTexture = !0;
  }
  copy(t) {
    return super.copy(t), this.sourceTexture = t.sourceTexture, this;
  }
}
class Yr extends an {
  /**
   * Constructs a new capsule geometry.
   *
   * @param {number} [radius=1] - Radius of the capsule.
   * @param {number} [height=1] - Height of the middle section.
   * @param {number} [capSegments=4] - Number of curve segments used to build each cap.
   * @param {number} [radialSegments=8] - Number of segmented faces around the circumference of the capsule. Must be an integer >= 3.
   * @param {number} [heightSegments=1] - Number of rows of faces along the height of the middle section. Must be an integer >= 1.
   */
  constructor(t = 1, e = 1, n = 4, r = 8, s = 1) {
    super(), this.type = "CapsuleGeometry", this.parameters = {
      radius: t,
      height: e,
      capSegments: n,
      radialSegments: r,
      heightSegments: s
    }, e = Math.max(0, e), n = Math.max(1, Math.floor(n)), r = Math.max(3, Math.floor(r)), s = Math.max(1, Math.floor(s));
    const a = [], o = [], c = [], l = [], u = e / 2, f = Math.PI / 2 * t, d = e, p = 2 * f + d, _ = n * 2 + s, y = r + 1, g = new W(), m = new W();
    for (let b = 0; b <= _; b++) {
      let T = 0, E = 0, h = 0, v = 0;
      if (b <= n) {
        const M = b / n, S = M * Math.PI / 2;
        E = -u - t * Math.cos(S), h = t * Math.sin(S), v = -t * Math.cos(S), T = M * f;
      } else if (b <= n + s) {
        const M = (b - n) / s;
        E = -u + M * e, h = t, v = 0, T = f + M * d;
      } else {
        const M = (b - n - s) / n, S = M * Math.PI / 2;
        E = u + t * Math.sin(S), h = t * Math.cos(S), v = t * Math.sin(S), T = f + d + M * f;
      }
      const x = Math.max(0, Math.min(1, T / p));
      let A = 0;
      b === 0 ? A = 0.5 / r : b === _ && (A = -0.5 / r);
      for (let M = 0; M <= r; M++) {
        const S = M / r, R = S * Math.PI * 2, P = Math.sin(R), O = Math.cos(R);
        m.x = -h * O, m.y = E, m.z = h * P, o.push(m.x, m.y, m.z), g.set(
          -h * O,
          v,
          h * P
        ), g.normalize(), c.push(g.x, g.y, g.z), l.push(S + A, x);
      }
      if (b > 0) {
        const M = (b - 1) * y;
        for (let S = 0; S < r; S++) {
          const R = M + S, P = M + S + 1, O = b * y + S, D = b * y + S + 1;
          a.push(R, P, O), a.push(P, D, O);
        }
      }
    }
    this.setIndex(a), this.setAttribute("position", new Ee(o, 3)), this.setAttribute("normal", new Ee(c, 3)), this.setAttribute("uv", new Ee(l, 2));
  }
  copy(t) {
    return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
  }
  /**
   * Factory method for creating an instance of this class from the given
   * JSON object.
   *
   * @param {Object} data - A JSON object representing the serialized geometry.
   * @return {CapsuleGeometry} A new instance.
   */
  static fromJSON(t) {
    return new Yr(t.radius, t.height, t.capSegments, t.radialSegments, t.heightSegments);
  }
}
class Xn {
  /**
   * Constructs a new curve.
   */
  constructor() {
    this.type = "Curve", this.arcLengthDivisions = 200, this.needsUpdate = !1, this.cacheArcLengths = null;
  }
  /**
   * This method returns a vector in 2D or 3D space (depending on the curve definition)
   * for the given interpolation factor.
   *
   * @abstract
   * @param {number} t - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
   * @param {(Vector2|Vector3)} [optionalTarget] - The optional target vector the result is written to.
   * @return {(Vector2|Vector3)} The position on the curve. It can be a 2D or 3D vector depending on the curve definition.
   */
  getPoint() {
    console.warn("THREE.Curve: .getPoint() not implemented.");
  }
  /**
   * This method returns a vector in 2D or 3D space (depending on the curve definition)
   * for the given interpolation factor. Unlike {@link Curve#getPoint}, this method honors the length
   * of the curve which equidistant samples.
   *
   * @param {number} u - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
   * @param {(Vector2|Vector3)} [optionalTarget] - The optional target vector the result is written to.
   * @return {(Vector2|Vector3)} The position on the curve. It can be a 2D or 3D vector depending on the curve definition.
   */
  getPointAt(t, e) {
    const n = this.getUtoTmapping(t);
    return this.getPoint(n, e);
  }
  /**
   * This method samples the curve via {@link Curve#getPoint} and returns an array of points representing
   * the curve shape.
   *
   * @param {number} [divisions=5] - The number of divisions.
   * @return {Array<(Vector2|Vector3)>} An array holding the sampled curve values. The number of points is `divisions + 1`.
   */
  getPoints(t = 5) {
    const e = [];
    for (let n = 0; n <= t; n++)
      e.push(this.getPoint(n / t));
    return e;
  }
  // Get sequence of points using getPointAt( u )
  /**
   * This method samples the curve via {@link Curve#getPointAt} and returns an array of points representing
   * the curve shape. Unlike {@link Curve#getPoints}, this method returns equi-spaced points across the entire
   * curve.
   *
   * @param {number} [divisions=5] - The number of divisions.
   * @return {Array<(Vector2|Vector3)>} An array holding the sampled curve values. The number of points is `divisions + 1`.
   */
  getSpacedPoints(t = 5) {
    const e = [];
    for (let n = 0; n <= t; n++)
      e.push(this.getPointAt(n / t));
    return e;
  }
  /**
   * Returns the total arc length of the curve.
   *
   * @return {number} The length of the curve.
   */
  getLength() {
    const t = this.getLengths();
    return t[t.length - 1];
  }
  /**
   * Returns an array of cumulative segment lengths of the curve.
   *
   * @param {number} [divisions=this.arcLengthDivisions] - The number of divisions.
   * @return {Array<number>} An array holding the cumulative segment lengths.
   */
  getLengths(t = this.arcLengthDivisions) {
    if (this.cacheArcLengths && this.cacheArcLengths.length === t + 1 && !this.needsUpdate)
      return this.cacheArcLengths;
    this.needsUpdate = !1;
    const e = [];
    let n, r = this.getPoint(0), s = 0;
    e.push(0);
    for (let a = 1; a <= t; a++)
      n = this.getPoint(a / t), s += n.distanceTo(r), e.push(s), r = n;
    return this.cacheArcLengths = e, e;
  }
  /**
   * Update the cumulative segment distance cache. The method must be called
   * every time curve parameters are changed. If an updated curve is part of a
   * composed curve like {@link CurvePath}, this method must be called on the
   * composed curve, too.
   */
  updateArcLengths() {
    this.needsUpdate = !0, this.getLengths();
  }
  /**
   * Given an interpolation factor in the range `[0,1]`, this method returns an updated
   * interpolation factor in the same range that can be ued to sample equidistant points
   * from a curve.
   *
   * @param {number} u - The interpolation factor.
   * @param {?number} distance - An optional distance on the curve.
   * @return {number} The updated interpolation factor.
   */
  getUtoTmapping(t, e = null) {
    const n = this.getLengths();
    let r = 0;
    const s = n.length;
    let a;
    e ? a = e : a = t * n[s - 1];
    let o = 0, c = s - 1, l;
    for (; o <= c; )
      if (r = Math.floor(o + (c - o) / 2), l = n[r] - a, l < 0)
        o = r + 1;
      else if (l > 0)
        c = r - 1;
      else {
        c = r;
        break;
      }
    if (r = c, n[r] === a)
      return r / (s - 1);
    const u = n[r], d = n[r + 1] - u, p = (a - u) / d;
    return (r + p) / (s - 1);
  }
  /**
   * Returns a unit vector tangent for the given interpolation factor.
   * If the derived curve does not implement its tangent derivation,
   * two points a small delta apart will be used to find its gradient
   * which seems to give a reasonable approximation.
   *
   * @param {number} t - The interpolation factor.
   * @param {(Vector2|Vector3)} [optionalTarget] - The optional target vector the result is written to.
   * @return {(Vector2|Vector3)} The tangent vector.
   */
  getTangent(t, e) {
    let r = t - 1e-4, s = t + 1e-4;
    r < 0 && (r = 0), s > 1 && (s = 1);
    const a = this.getPoint(r), o = this.getPoint(s), c = e || (a.isVector2 ? new qt() : new W());
    return c.copy(o).sub(a).normalize(), c;
  }
  /**
   * Same as {@link Curve#getTangent} but with equidistant samples.
   *
   * @param {number} u - The interpolation factor.
   * @param {(Vector2|Vector3)} [optionalTarget] - The optional target vector the result is written to.
   * @return {(Vector2|Vector3)} The tangent vector.
   * @see {@link Curve#getPointAt}
   */
  getTangentAt(t, e) {
    const n = this.getUtoTmapping(t);
    return this.getTangent(n, e);
  }
  /**
   * Generates the Frenet Frames. Requires a curve definition in 3D space. Used
   * in geometries like {@link TubeGeometry} or {@link ExtrudeGeometry}.
   *
   * @param {number} segments - The number of segments.
   * @param {boolean} [closed=false] - Whether the curve is closed or not.
   * @return {{tangents: Array<Vector3>, normals: Array<Vector3>, binormals: Array<Vector3>}} The Frenet Frames.
   */
  computeFrenetFrames(t, e = !1) {
    const n = new W(), r = [], s = [], a = [], o = new W(), c = new ge();
    for (let p = 0; p <= t; p++) {
      const _ = p / t;
      r[p] = this.getTangentAt(_, new W());
    }
    s[0] = new W(), a[0] = new W();
    let l = Number.MAX_VALUE;
    const u = Math.abs(r[0].x), f = Math.abs(r[0].y), d = Math.abs(r[0].z);
    u <= l && (l = u, n.set(1, 0, 0)), f <= l && (l = f, n.set(0, 1, 0)), d <= l && n.set(0, 0, 1), o.crossVectors(r[0], n).normalize(), s[0].crossVectors(r[0], o), a[0].crossVectors(r[0], s[0]);
    for (let p = 1; p <= t; p++) {
      if (s[p] = s[p - 1].clone(), a[p] = a[p - 1].clone(), o.crossVectors(r[p - 1], r[p]), o.length() > Number.EPSILON) {
        o.normalize();
        const _ = Math.acos(Qt(r[p - 1].dot(r[p]), -1, 1));
        s[p].applyMatrix4(c.makeRotationAxis(o, _));
      }
      a[p].crossVectors(r[p], s[p]);
    }
    if (e === !0) {
      let p = Math.acos(Qt(s[0].dot(s[t]), -1, 1));
      p /= t, r[0].dot(o.crossVectors(s[0], s[t])) > 0 && (p = -p);
      for (let _ = 1; _ <= t; _++)
        s[_].applyMatrix4(c.makeRotationAxis(r[_], p * _)), a[_].crossVectors(r[_], s[_]);
    }
    return {
      tangents: r,
      normals: s,
      binormals: a
    };
  }
  /**
   * Returns a new curve with copied values from this instance.
   *
   * @return {Curve} A clone of this instance.
   */
  clone() {
    return new this.constructor().copy(this);
  }
  /**
   * Copies the values of the given curve to this instance.
   *
   * @param {Curve} source - The curve to copy.
   * @return {Curve} A reference to this curve.
   */
  copy(t) {
    return this.arcLengthDivisions = t.arcLengthDivisions, this;
  }
  /**
   * Serializes the curve into JSON.
   *
   * @return {Object} A JSON object representing the serialized curve.
   * @see {@link ObjectLoader#parse}
   */
  toJSON() {
    const t = {
      metadata: {
        version: 4.7,
        type: "Curve",
        generator: "Curve.toJSON"
      }
    };
    return t.arcLengthDivisions = this.arcLengthDivisions, t.type = this.type, t;
  }
  /**
   * Deserializes the curve from the given JSON.
   *
   * @param {Object} json - The JSON holding the serialized curve.
   * @return {Curve} A reference to this curve.
   */
  fromJSON(t) {
    return this.arcLengthDivisions = t.arcLengthDivisions, this;
  }
}
class Dl extends Xn {
  /**
   * Constructs a new ellipse curve.
   *
   * @param {number} [aX=0] - The X center of the ellipse.
   * @param {number} [aY=0] - The Y center of the ellipse.
   * @param {number} [xRadius=1] - The radius of the ellipse in the x direction.
   * @param {number} [yRadius=1] - The radius of the ellipse in the y direction.
   * @param {number} [aStartAngle=0] - The start angle of the curve in radians starting from the positive X axis.
   * @param {number} [aEndAngle=Math.PI*2] - The end angle of the curve in radians starting from the positive X axis.
   * @param {boolean} [aClockwise=false] - Whether the ellipse is drawn clockwise or not.
   * @param {number} [aRotation=0] - The rotation angle of the ellipse in radians, counterclockwise from the positive X axis.
   */
  constructor(t = 0, e = 0, n = 1, r = 1, s = 0, a = Math.PI * 2, o = !1, c = 0) {
    super(), this.isEllipseCurve = !0, this.type = "EllipseCurve", this.aX = t, this.aY = e, this.xRadius = n, this.yRadius = r, this.aStartAngle = s, this.aEndAngle = a, this.aClockwise = o, this.aRotation = c;
  }
  /**
   * Returns a point on the curve.
   *
   * @param {number} t - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
   * @param {Vector2} [optionalTarget] - The optional target vector the result is written to.
   * @return {Vector2} The position on the curve.
   */
  getPoint(t, e = new qt()) {
    const n = e, r = Math.PI * 2;
    let s = this.aEndAngle - this.aStartAngle;
    const a = Math.abs(s) < Number.EPSILON;
    for (; s < 0; ) s += r;
    for (; s > r; ) s -= r;
    s < Number.EPSILON && (a ? s = 0 : s = r), this.aClockwise === !0 && !a && (s === r ? s = -r : s = s - r);
    const o = this.aStartAngle + t * s;
    let c = this.aX + this.xRadius * Math.cos(o), l = this.aY + this.yRadius * Math.sin(o);
    if (this.aRotation !== 0) {
      const u = Math.cos(this.aRotation), f = Math.sin(this.aRotation), d = c - this.aX, p = l - this.aY;
      c = d * u - p * f + this.aX, l = d * f + p * u + this.aY;
    }
    return n.set(c, l);
  }
  copy(t) {
    return super.copy(t), this.aX = t.aX, this.aY = t.aY, this.xRadius = t.xRadius, this.yRadius = t.yRadius, this.aStartAngle = t.aStartAngle, this.aEndAngle = t.aEndAngle, this.aClockwise = t.aClockwise, this.aRotation = t.aRotation, this;
  }
  toJSON() {
    const t = super.toJSON();
    return t.aX = this.aX, t.aY = this.aY, t.xRadius = this.xRadius, t.yRadius = this.yRadius, t.aStartAngle = this.aStartAngle, t.aEndAngle = this.aEndAngle, t.aClockwise = this.aClockwise, t.aRotation = this.aRotation, t;
  }
  fromJSON(t) {
    return super.fromJSON(t), this.aX = t.aX, this.aY = t.aY, this.xRadius = t.xRadius, this.yRadius = t.yRadius, this.aStartAngle = t.aStartAngle, this.aEndAngle = t.aEndAngle, this.aClockwise = t.aClockwise, this.aRotation = t.aRotation, this;
  }
}
class Fh extends Dl {
  /**
   * Constructs a new arc curve.
   *
   * @param {number} [aX=0] - The X center of the ellipse.
   * @param {number} [aY=0] - The Y center of the ellipse.
   * @param {number} [aRadius=1] - The radius of the ellipse in the x direction.
   * @param {number} [aStartAngle=0] - The start angle of the curve in radians starting from the positive X axis.
   * @param {number} [aEndAngle=Math.PI*2] - The end angle of the curve in radians starting from the positive X axis.
   * @param {boolean} [aClockwise=false] - Whether the ellipse is drawn clockwise or not.
   */
  constructor(t, e, n, r, s, a) {
    super(t, e, n, n, r, s, a), this.isArcCurve = !0, this.type = "ArcCurve";
  }
}
function Go() {
  let i = 0, t = 0, e = 0, n = 0;
  function r(s, a, o, c) {
    i = s, t = o, e = -3 * s + 3 * a - 2 * o - c, n = 2 * s - 2 * a + o + c;
  }
  return {
    initCatmullRom: function(s, a, o, c, l) {
      r(a, o, l * (o - s), l * (c - a));
    },
    initNonuniformCatmullRom: function(s, a, o, c, l, u, f) {
      let d = (a - s) / l - (o - s) / (l + u) + (o - a) / u, p = (o - a) / u - (c - a) / (u + f) + (c - o) / f;
      d *= u, p *= u, r(a, o, d, p);
    },
    calc: function(s) {
      const a = s * s, o = a * s;
      return i + t * s + e * a + n * o;
    }
  };
}
const Ts = /* @__PURE__ */ new W(), Ta = /* @__PURE__ */ new Go(), Aa = /* @__PURE__ */ new Go(), wa = /* @__PURE__ */ new Go();
class Vo extends Xn {
  /**
   * Constructs a new Catmull-Rom curve.
   *
   * @param {Array<Vector3>} [points] - An array of 3D points defining the curve.
   * @param {boolean} [closed=false] - Whether the curve is closed or not.
   * @param {('centripetal'|'chordal'|'catmullrom')} [curveType='centripetal'] - The curve type.
   * @param {number} [tension=0.5] - Tension of the curve.
   */
  constructor(t = [], e = !1, n = "centripetal", r = 0.5) {
    super(), this.isCatmullRomCurve3 = !0, this.type = "CatmullRomCurve3", this.points = t, this.closed = e, this.curveType = n, this.tension = r;
  }
  /**
   * Returns a point on the curve.
   *
   * @param {number} t - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
   * @param {Vector3} [optionalTarget] - The optional target vector the result is written to.
   * @return {Vector3} The position on the curve.
   */
  getPoint(t, e = new W()) {
    const n = e, r = this.points, s = r.length, a = (s - (this.closed ? 0 : 1)) * t;
    let o = Math.floor(a), c = a - o;
    this.closed ? o += o > 0 ? 0 : (Math.floor(Math.abs(o) / s) + 1) * s : c === 0 && o === s - 1 && (o = s - 2, c = 1);
    let l, u;
    this.closed || o > 0 ? l = r[(o - 1) % s] : (Ts.subVectors(r[0], r[1]).add(r[0]), l = Ts);
    const f = r[o % s], d = r[(o + 1) % s];
    if (this.closed || o + 2 < s ? u = r[(o + 2) % s] : (Ts.subVectors(r[s - 1], r[s - 2]).add(r[s - 1]), u = Ts), this.curveType === "centripetal" || this.curveType === "chordal") {
      const p = this.curveType === "chordal" ? 0.5 : 0.25;
      let _ = Math.pow(l.distanceToSquared(f), p), y = Math.pow(f.distanceToSquared(d), p), g = Math.pow(d.distanceToSquared(u), p);
      y < 1e-4 && (y = 1), _ < 1e-4 && (_ = y), g < 1e-4 && (g = y), Ta.initNonuniformCatmullRom(l.x, f.x, d.x, u.x, _, y, g), Aa.initNonuniformCatmullRom(l.y, f.y, d.y, u.y, _, y, g), wa.initNonuniformCatmullRom(l.z, f.z, d.z, u.z, _, y, g);
    } else this.curveType === "catmullrom" && (Ta.initCatmullRom(l.x, f.x, d.x, u.x, this.tension), Aa.initCatmullRom(l.y, f.y, d.y, u.y, this.tension), wa.initCatmullRom(l.z, f.z, d.z, u.z, this.tension));
    return n.set(
      Ta.calc(c),
      Aa.calc(c),
      wa.calc(c)
    ), n;
  }
  copy(t) {
    super.copy(t), this.points = [];
    for (let e = 0, n = t.points.length; e < n; e++) {
      const r = t.points[e];
      this.points.push(r.clone());
    }
    return this.closed = t.closed, this.curveType = t.curveType, this.tension = t.tension, this;
  }
  toJSON() {
    const t = super.toJSON();
    t.points = [];
    for (let e = 0, n = this.points.length; e < n; e++) {
      const r = this.points[e];
      t.points.push(r.toArray());
    }
    return t.closed = this.closed, t.curveType = this.curveType, t.tension = this.tension, t;
  }
  fromJSON(t) {
    super.fromJSON(t), this.points = [];
    for (let e = 0, n = t.points.length; e < n; e++) {
      const r = t.points[e];
      this.points.push(new W().fromArray(r));
    }
    return this.closed = t.closed, this.curveType = t.curveType, this.tension = t.tension, this;
  }
}
function Tc(i, t, e, n, r) {
  const s = (n - t) * 0.5, a = (r - e) * 0.5, o = i * i, c = i * o;
  return (2 * e - 2 * n + s + a) * c + (-3 * e + 3 * n - 2 * s - a) * o + s * i + e;
}
function Oh(i, t) {
  const e = 1 - i;
  return e * e * t;
}
function Bh(i, t) {
  return 2 * (1 - i) * i * t;
}
function zh(i, t) {
  return i * i * t;
}
function Or(i, t, e, n) {
  return Oh(i, t) + Bh(i, e) + zh(i, n);
}
function kh(i, t) {
  const e = 1 - i;
  return e * e * e * t;
}
function Hh(i, t) {
  const e = 1 - i;
  return 3 * e * e * i * t;
}
function Gh(i, t) {
  return 3 * (1 - i) * i * i * t;
}
function Vh(i, t) {
  return i * i * i * t;
}
function Br(i, t, e, n, r) {
  return kh(i, t) + Hh(i, e) + Gh(i, n) + Vh(i, r);
}
class Wh extends Xn {
  /**
   * Constructs a new Cubic Bezier curve.
   *
   * @param {Vector2} [v0] - The start point.
   * @param {Vector2} [v1] - The first control point.
   * @param {Vector2} [v2] - The second control point.
   * @param {Vector2} [v3] - The end point.
   */
  constructor(t = new qt(), e = new qt(), n = new qt(), r = new qt()) {
    super(), this.isCubicBezierCurve = !0, this.type = "CubicBezierCurve", this.v0 = t, this.v1 = e, this.v2 = n, this.v3 = r;
  }
  /**
   * Returns a point on the curve.
   *
   * @param {number} t - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
   * @param {Vector2} [optionalTarget] - The optional target vector the result is written to.
   * @return {Vector2} The position on the curve.
   */
  getPoint(t, e = new qt()) {
    const n = e, r = this.v0, s = this.v1, a = this.v2, o = this.v3;
    return n.set(
      Br(t, r.x, s.x, a.x, o.x),
      Br(t, r.y, s.y, a.y, o.y)
    ), n;
  }
  copy(t) {
    return super.copy(t), this.v0.copy(t.v0), this.v1.copy(t.v1), this.v2.copy(t.v2), this.v3.copy(t.v3), this;
  }
  toJSON() {
    const t = super.toJSON();
    return t.v0 = this.v0.toArray(), t.v1 = this.v1.toArray(), t.v2 = this.v2.toArray(), t.v3 = this.v3.toArray(), t;
  }
  fromJSON(t) {
    return super.fromJSON(t), this.v0.fromArray(t.v0), this.v1.fromArray(t.v1), this.v2.fromArray(t.v2), this.v3.fromArray(t.v3), this;
  }
}
class Xh extends Xn {
  /**
   * Constructs a new Cubic Bezier curve.
   *
   * @param {Vector3} [v0] - The start point.
   * @param {Vector3} [v1] - The first control point.
   * @param {Vector3} [v2] - The second control point.
   * @param {Vector3} [v3] - The end point.
   */
  constructor(t = new W(), e = new W(), n = new W(), r = new W()) {
    super(), this.isCubicBezierCurve3 = !0, this.type = "CubicBezierCurve3", this.v0 = t, this.v1 = e, this.v2 = n, this.v3 = r;
  }
  /**
   * Returns a point on the curve.
   *
   * @param {number} t - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
   * @param {Vector3} [optionalTarget] - The optional target vector the result is written to.
   * @return {Vector3} The position on the curve.
   */
  getPoint(t, e = new W()) {
    const n = e, r = this.v0, s = this.v1, a = this.v2, o = this.v3;
    return n.set(
      Br(t, r.x, s.x, a.x, o.x),
      Br(t, r.y, s.y, a.y, o.y),
      Br(t, r.z, s.z, a.z, o.z)
    ), n;
  }
  copy(t) {
    return super.copy(t), this.v0.copy(t.v0), this.v1.copy(t.v1), this.v2.copy(t.v2), this.v3.copy(t.v3), this;
  }
  toJSON() {
    const t = super.toJSON();
    return t.v0 = this.v0.toArray(), t.v1 = this.v1.toArray(), t.v2 = this.v2.toArray(), t.v3 = this.v3.toArray(), t;
  }
  fromJSON(t) {
    return super.fromJSON(t), this.v0.fromArray(t.v0), this.v1.fromArray(t.v1), this.v2.fromArray(t.v2), this.v3.fromArray(t.v3), this;
  }
}
class qh extends Xn {
  /**
   * Constructs a new line curve.
   *
   * @param {Vector2} [v1] - The start point.
   * @param {Vector2} [v2] - The end point.
   */
  constructor(t = new qt(), e = new qt()) {
    super(), this.isLineCurve = !0, this.type = "LineCurve", this.v1 = t, this.v2 = e;
  }
  /**
   * Returns a point on the line.
   *
   * @param {number} t - A interpolation factor representing a position on the line. Must be in the range `[0,1]`.
   * @param {Vector2} [optionalTarget] - The optional target vector the result is written to.
   * @return {Vector2} The position on the line.
   */
  getPoint(t, e = new qt()) {
    const n = e;
    return t === 1 ? n.copy(this.v2) : (n.copy(this.v2).sub(this.v1), n.multiplyScalar(t).add(this.v1)), n;
  }
  // Line curve is linear, so we can overwrite default getPointAt
  getPointAt(t, e) {
    return this.getPoint(t, e);
  }
  getTangent(t, e = new qt()) {
    return e.subVectors(this.v2, this.v1).normalize();
  }
  getTangentAt(t, e) {
    return this.getTangent(t, e);
  }
  copy(t) {
    return super.copy(t), this.v1.copy(t.v1), this.v2.copy(t.v2), this;
  }
  toJSON() {
    const t = super.toJSON();
    return t.v1 = this.v1.toArray(), t.v2 = this.v2.toArray(), t;
  }
  fromJSON(t) {
    return super.fromJSON(t), this.v1.fromArray(t.v1), this.v2.fromArray(t.v2), this;
  }
}
class Yh extends Xn {
  /**
   * Constructs a new line curve.
   *
   * @param {Vector3} [v1] - The start point.
   * @param {Vector3} [v2] - The end point.
   */
  constructor(t = new W(), e = new W()) {
    super(), this.isLineCurve3 = !0, this.type = "LineCurve3", this.v1 = t, this.v2 = e;
  }
  /**
   * Returns a point on the line.
   *
   * @param {number} t - A interpolation factor representing a position on the line. Must be in the range `[0,1]`.
   * @param {Vector3} [optionalTarget] - The optional target vector the result is written to.
   * @return {Vector3} The position on the line.
   */
  getPoint(t, e = new W()) {
    const n = e;
    return t === 1 ? n.copy(this.v2) : (n.copy(this.v2).sub(this.v1), n.multiplyScalar(t).add(this.v1)), n;
  }
  // Line curve is linear, so we can overwrite default getPointAt
  getPointAt(t, e) {
    return this.getPoint(t, e);
  }
  getTangent(t, e = new W()) {
    return e.subVectors(this.v2, this.v1).normalize();
  }
  getTangentAt(t, e) {
    return this.getTangent(t, e);
  }
  copy(t) {
    return super.copy(t), this.v1.copy(t.v1), this.v2.copy(t.v2), this;
  }
  toJSON() {
    const t = super.toJSON();
    return t.v1 = this.v1.toArray(), t.v2 = this.v2.toArray(), t;
  }
  fromJSON(t) {
    return super.fromJSON(t), this.v1.fromArray(t.v1), this.v2.fromArray(t.v2), this;
  }
}
class $h extends Xn {
  /**
   * Constructs a new Quadratic Bezier curve.
   *
   * @param {Vector2} [v0] - The start point.
   * @param {Vector2} [v1] - The control point.
   * @param {Vector2} [v2] - The end point.
   */
  constructor(t = new qt(), e = new qt(), n = new qt()) {
    super(), this.isQuadraticBezierCurve = !0, this.type = "QuadraticBezierCurve", this.v0 = t, this.v1 = e, this.v2 = n;
  }
  /**
   * Returns a point on the curve.
   *
   * @param {number} t - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
   * @param {Vector2} [optionalTarget] - The optional target vector the result is written to.
   * @return {Vector2} The position on the curve.
   */
  getPoint(t, e = new qt()) {
    const n = e, r = this.v0, s = this.v1, a = this.v2;
    return n.set(
      Or(t, r.x, s.x, a.x),
      Or(t, r.y, s.y, a.y)
    ), n;
  }
  copy(t) {
    return super.copy(t), this.v0.copy(t.v0), this.v1.copy(t.v1), this.v2.copy(t.v2), this;
  }
  toJSON() {
    const t = super.toJSON();
    return t.v0 = this.v0.toArray(), t.v1 = this.v1.toArray(), t.v2 = this.v2.toArray(), t;
  }
  fromJSON(t) {
    return super.fromJSON(t), this.v0.fromArray(t.v0), this.v1.fromArray(t.v1), this.v2.fromArray(t.v2), this;
  }
}
class Il extends Xn {
  /**
   * Constructs a new Quadratic Bezier curve.
   *
   * @param {Vector3} [v0] - The start point.
   * @param {Vector3} [v1] - The control point.
   * @param {Vector3} [v2] - The end point.
   */
  constructor(t = new W(), e = new W(), n = new W()) {
    super(), this.isQuadraticBezierCurve3 = !0, this.type = "QuadraticBezierCurve3", this.v0 = t, this.v1 = e, this.v2 = n;
  }
  /**
   * Returns a point on the curve.
   *
   * @param {number} t - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
   * @param {Vector3} [optionalTarget] - The optional target vector the result is written to.
   * @return {Vector3} The position on the curve.
   */
  getPoint(t, e = new W()) {
    const n = e, r = this.v0, s = this.v1, a = this.v2;
    return n.set(
      Or(t, r.x, s.x, a.x),
      Or(t, r.y, s.y, a.y),
      Or(t, r.z, s.z, a.z)
    ), n;
  }
  copy(t) {
    return super.copy(t), this.v0.copy(t.v0), this.v1.copy(t.v1), this.v2.copy(t.v2), this;
  }
  toJSON() {
    const t = super.toJSON();
    return t.v0 = this.v0.toArray(), t.v1 = this.v1.toArray(), t.v2 = this.v2.toArray(), t;
  }
  fromJSON(t) {
    return super.fromJSON(t), this.v0.fromArray(t.v0), this.v1.fromArray(t.v1), this.v2.fromArray(t.v2), this;
  }
}
class Kh extends Xn {
  /**
   * Constructs a new 2D spline curve.
   *
   * @param {Array<Vector2>} [points] -  An array of 2D points defining the curve.
   */
  constructor(t = []) {
    super(), this.isSplineCurve = !0, this.type = "SplineCurve", this.points = t;
  }
  /**
   * Returns a point on the curve.
   *
   * @param {number} t - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
   * @param {Vector2} [optionalTarget] - The optional target vector the result is written to.
   * @return {Vector2} The position on the curve.
   */
  getPoint(t, e = new qt()) {
    const n = e, r = this.points, s = (r.length - 1) * t, a = Math.floor(s), o = s - a, c = r[a === 0 ? a : a - 1], l = r[a], u = r[a > r.length - 2 ? r.length - 1 : a + 1], f = r[a > r.length - 3 ? r.length - 1 : a + 2];
    return n.set(
      Tc(o, c.x, l.x, u.x, f.x),
      Tc(o, c.y, l.y, u.y, f.y)
    ), n;
  }
  copy(t) {
    super.copy(t), this.points = [];
    for (let e = 0, n = t.points.length; e < n; e++) {
      const r = t.points[e];
      this.points.push(r.clone());
    }
    return this;
  }
  toJSON() {
    const t = super.toJSON();
    t.points = [];
    for (let e = 0, n = this.points.length; e < n; e++) {
      const r = this.points[e];
      t.points.push(r.toArray());
    }
    return t;
  }
  fromJSON(t) {
    super.fromJSON(t), this.points = [];
    for (let e = 0, n = t.points.length; e < n; e++) {
      const r = t.points[e];
      this.points.push(new qt().fromArray(r));
    }
    return this;
  }
}
var Zh = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  ArcCurve: Fh,
  CatmullRomCurve3: Vo,
  CubicBezierCurve: Wh,
  CubicBezierCurve3: Xh,
  EllipseCurve: Dl,
  LineCurve: qh,
  LineCurve3: Yh,
  QuadraticBezierCurve: $h,
  QuadraticBezierCurve3: Il,
  SplineCurve: Kh
});
class Oi extends an {
  /**
   * Constructs a new plane geometry.
   *
   * @param {number} [width=1] - The width along the X axis.
   * @param {number} [height=1] - The height along the Y axis
   * @param {number} [widthSegments=1] - The number of segments along the X axis.
   * @param {number} [heightSegments=1] - The number of segments along the Y axis.
   */
  constructor(t = 1, e = 1, n = 1, r = 1) {
    super(), this.type = "PlaneGeometry", this.parameters = {
      width: t,
      height: e,
      widthSegments: n,
      heightSegments: r
    };
    const s = t / 2, a = e / 2, o = Math.floor(n), c = Math.floor(r), l = o + 1, u = c + 1, f = t / o, d = e / c, p = [], _ = [], y = [], g = [];
    for (let m = 0; m < u; m++) {
      const b = m * d - a;
      for (let T = 0; T < l; T++) {
        const E = T * f - s;
        _.push(E, -b, 0), y.push(0, 0, 1), g.push(T / o), g.push(1 - m / c);
      }
    }
    for (let m = 0; m < c; m++)
      for (let b = 0; b < o; b++) {
        const T = b + l * m, E = b + l * (m + 1), h = b + 1 + l * (m + 1), v = b + 1 + l * m;
        p.push(T, E, v), p.push(E, h, v);
      }
    this.setIndex(p), this.setAttribute("position", new Ee(_, 3)), this.setAttribute("normal", new Ee(y, 3)), this.setAttribute("uv", new Ee(g, 2));
  }
  copy(t) {
    return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
  }
  /**
   * Factory method for creating an instance of this class from the given
   * JSON object.
   *
   * @param {Object} data - A JSON object representing the serialized geometry.
   * @return {PlaneGeometry} A new instance.
   */
  static fromJSON(t) {
    return new Oi(t.width, t.height, t.widthSegments, t.heightSegments);
  }
}
class li extends an {
  /**
   * Constructs a new sphere geometry.
   *
   * @param {number} [radius=1] - The sphere radius.
   * @param {number} [widthSegments=32] - The number of horizontal segments. Minimum value is `3`.
   * @param {number} [heightSegments=16] - The number of vertical segments. Minimum value is `2`.
   * @param {number} [phiStart=0] - The horizontal starting angle in radians.
   * @param {number} [phiLength=Math.PI*2] - The horizontal sweep angle size.
   * @param {number} [thetaStart=0] - The vertical starting angle in radians.
   * @param {number} [thetaLength=Math.PI] - The vertical sweep angle size.
   */
  constructor(t = 1, e = 32, n = 16, r = 0, s = Math.PI * 2, a = 0, o = Math.PI) {
    super(), this.type = "SphereGeometry", this.parameters = {
      radius: t,
      widthSegments: e,
      heightSegments: n,
      phiStart: r,
      phiLength: s,
      thetaStart: a,
      thetaLength: o
    }, e = Math.max(3, Math.floor(e)), n = Math.max(2, Math.floor(n));
    const c = Math.min(a + o, Math.PI);
    let l = 0;
    const u = [], f = new W(), d = new W(), p = [], _ = [], y = [], g = [];
    for (let m = 0; m <= n; m++) {
      const b = [], T = m / n;
      let E = 0;
      m === 0 && a === 0 ? E = 0.5 / e : m === n && c === Math.PI && (E = -0.5 / e);
      for (let h = 0; h <= e; h++) {
        const v = h / e;
        f.x = -t * Math.cos(r + v * s) * Math.sin(a + T * o), f.y = t * Math.cos(a + T * o), f.z = t * Math.sin(r + v * s) * Math.sin(a + T * o), _.push(f.x, f.y, f.z), d.copy(f).normalize(), y.push(d.x, d.y, d.z), g.push(v + E, 1 - T), b.push(l++);
      }
      u.push(b);
    }
    for (let m = 0; m < n; m++)
      for (let b = 0; b < e; b++) {
        const T = u[m][b + 1], E = u[m][b], h = u[m + 1][b], v = u[m + 1][b + 1];
        (m !== 0 || a > 0) && p.push(T, E, v), (m !== n - 1 || c < Math.PI) && p.push(E, h, v);
      }
    this.setIndex(p), this.setAttribute("position", new Ee(_, 3)), this.setAttribute("normal", new Ee(y, 3)), this.setAttribute("uv", new Ee(g, 2));
  }
  copy(t) {
    return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
  }
  /**
   * Factory method for creating an instance of this class from the given
   * JSON object.
   *
   * @param {Object} data - A JSON object representing the serialized geometry.
   * @return {SphereGeometry} A new instance.
   */
  static fromJSON(t) {
    return new li(t.radius, t.widthSegments, t.heightSegments, t.phiStart, t.phiLength, t.thetaStart, t.thetaLength);
  }
}
class qs extends an {
  /**
   * Constructs a new torus geometry.
   *
   * @param {number} [radius=1] - Radius of the torus, from the center of the torus to the center of the tube.
   * @param {number} [tube=0.4] - Radius of the tube. Must be smaller than `radius`.
   * @param {number} [radialSegments=12] - The number of radial segments.
   * @param {number} [tubularSegments=48] - The number of tubular segments.
   * @param {number} [arc=Math.PI*2] - Central angle in radians.
   */
  constructor(t = 1, e = 0.4, n = 12, r = 48, s = Math.PI * 2) {
    super(), this.type = "TorusGeometry", this.parameters = {
      radius: t,
      tube: e,
      radialSegments: n,
      tubularSegments: r,
      arc: s
    }, n = Math.floor(n), r = Math.floor(r);
    const a = [], o = [], c = [], l = [], u = new W(), f = new W(), d = new W();
    for (let p = 0; p <= n; p++)
      for (let _ = 0; _ <= r; _++) {
        const y = _ / r * s, g = p / n * Math.PI * 2;
        f.x = (t + e * Math.cos(g)) * Math.cos(y), f.y = (t + e * Math.cos(g)) * Math.sin(y), f.z = e * Math.sin(g), o.push(f.x, f.y, f.z), u.x = t * Math.cos(y), u.y = t * Math.sin(y), d.subVectors(f, u).normalize(), c.push(d.x, d.y, d.z), l.push(_ / r), l.push(p / n);
      }
    for (let p = 1; p <= n; p++)
      for (let _ = 1; _ <= r; _++) {
        const y = (r + 1) * p + _ - 1, g = (r + 1) * (p - 1) + _ - 1, m = (r + 1) * (p - 1) + _, b = (r + 1) * p + _;
        a.push(y, g, b), a.push(g, m, b);
      }
    this.setIndex(a), this.setAttribute("position", new Ee(o, 3)), this.setAttribute("normal", new Ee(c, 3)), this.setAttribute("uv", new Ee(l, 2));
  }
  copy(t) {
    return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
  }
  /**
   * Factory method for creating an instance of this class from the given
   * JSON object.
   *
   * @param {Object} data - A JSON object representing the serialized geometry.
   * @return {TorusGeometry} A new instance.
   */
  static fromJSON(t) {
    return new qs(t.radius, t.tube, t.radialSegments, t.tubularSegments, t.arc);
  }
}
class Ys extends an {
  /**
   * Constructs a new tube geometry.
   *
   * @param {Curve} [path=QuadraticBezierCurve3] - A 3D curve defining the path of the tube.
   * @param {number} [tubularSegments=64] - The number of segments that make up the tube.
   * @param {number} [radius=1] -The radius of the tube.
   * @param {number} [radialSegments=8] - The number of segments that make up the cross-section.
   * @param {boolean} [closed=false] - Whether the tube is closed or not.
   */
  constructor(t = new Il(new W(-1, -1, 0), new W(-1, 1, 0), new W(1, 1, 0)), e = 64, n = 1, r = 8, s = !1) {
    super(), this.type = "TubeGeometry", this.parameters = {
      path: t,
      tubularSegments: e,
      radius: n,
      radialSegments: r,
      closed: s
    };
    const a = t.computeFrenetFrames(e, s);
    this.tangents = a.tangents, this.normals = a.normals, this.binormals = a.binormals;
    const o = new W(), c = new W(), l = new qt();
    let u = new W();
    const f = [], d = [], p = [], _ = [];
    y(), this.setIndex(_), this.setAttribute("position", new Ee(f, 3)), this.setAttribute("normal", new Ee(d, 3)), this.setAttribute("uv", new Ee(p, 2));
    function y() {
      for (let T = 0; T < e; T++)
        g(T);
      g(s === !1 ? e : 0), b(), m();
    }
    function g(T) {
      u = t.getPointAt(T / e, u);
      const E = a.normals[T], h = a.binormals[T];
      for (let v = 0; v <= r; v++) {
        const x = v / r * Math.PI * 2, A = Math.sin(x), M = -Math.cos(x);
        c.x = M * E.x + A * h.x, c.y = M * E.y + A * h.y, c.z = M * E.z + A * h.z, c.normalize(), d.push(c.x, c.y, c.z), o.x = u.x + n * c.x, o.y = u.y + n * c.y, o.z = u.z + n * c.z, f.push(o.x, o.y, o.z);
      }
    }
    function m() {
      for (let T = 1; T <= e; T++)
        for (let E = 1; E <= r; E++) {
          const h = (r + 1) * (T - 1) + (E - 1), v = (r + 1) * T + (E - 1), x = (r + 1) * T + E, A = (r + 1) * (T - 1) + E;
          _.push(h, v, A), _.push(v, x, A);
        }
    }
    function b() {
      for (let T = 0; T <= e; T++)
        for (let E = 0; E <= r; E++)
          l.x = T / e, l.y = E / r, p.push(l.x, l.y);
    }
  }
  copy(t) {
    return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
  }
  toJSON() {
    const t = super.toJSON();
    return t.path = this.parameters.path.toJSON(), t;
  }
  /**
   * Factory method for creating an instance of this class from the given
   * JSON object.
   *
   * @param {Object} data - A JSON object representing the serialized geometry.
   * @return {TubeGeometry} A new instance.
   */
  static fromJSON(t) {
    return new Ys(
      new Zh[t.path.type]().fromJSON(t.path),
      t.tubularSegments,
      t.radius,
      t.radialSegments,
      t.closed
    );
  }
}
class Jh extends Xs {
  /**
   * Constructs a new mesh depth material.
   *
   * @param {Object} [parameters] - An object with one or more properties
   * defining the material's appearance. Any property of the material
   * (including any property from inherited materials) can be passed
   * in here. Color values can be passed any type of value accepted
   * by {@link Color#set}.
   */
  constructor(t) {
    super(), this.isMeshDepthMaterial = !0, this.type = "MeshDepthMaterial", this.depthPacking = Wu, this.map = null, this.alphaMap = null, this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.wireframe = !1, this.wireframeLinewidth = 1, this.setValues(t);
  }
  copy(t) {
    return super.copy(t), this.depthPacking = t.depthPacking, this.map = t.map, this.alphaMap = t.alphaMap, this.displacementMap = t.displacementMap, this.displacementScale = t.displacementScale, this.displacementBias = t.displacementBias, this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this;
  }
}
class Qh extends Xs {
  /**
   * Constructs a new mesh distance material.
   *
   * @param {Object} [parameters] - An object with one or more properties
   * defining the material's appearance. Any property of the material
   * (including any property from inherited materials) can be passed
   * in here. Color values can be passed any type of value accepted
   * by {@link Color#set}.
   */
  constructor(t) {
    super(), this.isMeshDistanceMaterial = !0, this.type = "MeshDistanceMaterial", this.map = null, this.alphaMap = null, this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.setValues(t);
  }
  copy(t) {
    return super.copy(t), this.map = t.map, this.alphaMap = t.alphaMap, this.displacementMap = t.displacementMap, this.displacementScale = t.displacementScale, this.displacementBias = t.displacementBias, this;
  }
}
class jh extends Al {
  /**
   * Constructs a new orthographic camera.
   *
   * @param {number} [left=-1] - The left plane of the camera's frustum.
   * @param {number} [right=1] - The right plane of the camera's frustum.
   * @param {number} [top=1] - The top plane of the camera's frustum.
   * @param {number} [bottom=-1] - The bottom plane of the camera's frustum.
   * @param {number} [near=0.1] - The camera's near plane.
   * @param {number} [far=2000] - The camera's far plane.
   */
  constructor(t = -1, e = 1, n = 1, r = -1, s = 0.1, a = 2e3) {
    super(), this.isOrthographicCamera = !0, this.type = "OrthographicCamera", this.zoom = 1, this.view = null, this.left = t, this.right = e, this.top = n, this.bottom = r, this.near = s, this.far = a, this.updateProjectionMatrix();
  }
  copy(t, e) {
    return super.copy(t, e), this.left = t.left, this.right = t.right, this.top = t.top, this.bottom = t.bottom, this.near = t.near, this.far = t.far, this.zoom = t.zoom, this.view = t.view === null ? null : Object.assign({}, t.view), this;
  }
  /**
   * Sets an offset in a larger frustum. This is useful for multi-window or
   * multi-monitor/multi-machine setups.
   *
   * @param {number} fullWidth - The full width of multiview setup.
   * @param {number} fullHeight - The full height of multiview setup.
   * @param {number} x - The horizontal offset of the subcamera.
   * @param {number} y - The vertical offset of the subcamera.
   * @param {number} width - The width of subcamera.
   * @param {number} height - The height of subcamera.
   * @see {@link PerspectiveCamera#setViewOffset}
   */
  setViewOffset(t, e, n, r, s, a) {
    this.view === null && (this.view = {
      enabled: !0,
      fullWidth: 1,
      fullHeight: 1,
      offsetX: 0,
      offsetY: 0,
      width: 1,
      height: 1
    }), this.view.enabled = !0, this.view.fullWidth = t, this.view.fullHeight = e, this.view.offsetX = n, this.view.offsetY = r, this.view.width = s, this.view.height = a, this.updateProjectionMatrix();
  }
  /**
   * Removes the view offset from the projection matrix.
   */
  clearViewOffset() {
    this.view !== null && (this.view.enabled = !1), this.updateProjectionMatrix();
  }
  /**
   * Updates the camera's projection matrix. Must be called after any change of
   * camera properties.
   */
  updateProjectionMatrix() {
    const t = (this.right - this.left) / (2 * this.zoom), e = (this.top - this.bottom) / (2 * this.zoom), n = (this.right + this.left) / 2, r = (this.top + this.bottom) / 2;
    let s = n - t, a = n + t, o = r + e, c = r - e;
    if (this.view !== null && this.view.enabled) {
      const l = (this.right - this.left) / this.view.fullWidth / this.zoom, u = (this.top - this.bottom) / this.view.fullHeight / this.zoom;
      s += l * this.view.offsetX, a = s + l * this.view.width, o -= u * this.view.offsetY, c = o - u * this.view.height;
    }
    this.projectionMatrix.makeOrthographic(s, a, o, c, this.near, this.far, this.coordinateSystem, this.reversedDepth), this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
  toJSON(t) {
    const e = super.toJSON(t);
    return e.object.zoom = this.zoom, e.object.left = this.left, e.object.right = this.right, e.object.top = this.top, e.object.bottom = this.bottom, e.object.near = this.near, e.object.far = this.far, this.view !== null && (e.object.view = Object.assign({}, this.view)), e;
  }
}
class tf extends en {
  /**
   * Constructs a new array camera.
   *
   * @param {Array<PerspectiveCamera>} [array=[]] - An array of perspective sub cameras.
   */
  constructor(t = []) {
    super(), this.isArrayCamera = !0, this.isMultiViewCamera = !1, this.cameras = t;
  }
}
function Ac(i, t, e, n) {
  const r = ef(n);
  switch (e) {
    // https://registry.khronos.org/OpenGL-Refpages/es3.0/html/glTexImage2D.xhtml
    case ml:
      return i * t;
    case Oo:
      return i * t / r.components * r.byteLength;
    case Bo:
      return i * t / r.components * r.byteLength;
    case _l:
      return i * t * 2 / r.components * r.byteLength;
    case zo:
      return i * t * 2 / r.components * r.byteLength;
    case gl:
      return i * t * 3 / r.components * r.byteLength;
    case _n:
      return i * t * 4 / r.components * r.byteLength;
    case ko:
      return i * t * 4 / r.components * r.byteLength;
    // https://registry.khronos.org/webgl/extensions/WEBGL_compressed_texture_s3tc_srgb/
    case Ps:
    case Ls:
      return Math.floor((i + 3) / 4) * Math.floor((t + 3) / 4) * 8;
    case Ds:
    case Is:
      return Math.floor((i + 3) / 4) * Math.floor((t + 3) / 4) * 16;
    // https://registry.khronos.org/webgl/extensions/WEBGL_compressed_texture_pvrtc/
    case Ja:
    case ja:
      return Math.max(i, 16) * Math.max(t, 8) / 4;
    case Za:
    case Qa:
      return Math.max(i, 8) * Math.max(t, 8) / 2;
    // https://registry.khronos.org/webgl/extensions/WEBGL_compressed_texture_etc/
    case to:
    case eo:
      return Math.floor((i + 3) / 4) * Math.floor((t + 3) / 4) * 8;
    case no:
      return Math.floor((i + 3) / 4) * Math.floor((t + 3) / 4) * 16;
    // https://registry.khronos.org/webgl/extensions/WEBGL_compressed_texture_astc/
    case io:
      return Math.floor((i + 3) / 4) * Math.floor((t + 3) / 4) * 16;
    case ro:
      return Math.floor((i + 4) / 5) * Math.floor((t + 3) / 4) * 16;
    case so:
      return Math.floor((i + 4) / 5) * Math.floor((t + 4) / 5) * 16;
    case ao:
      return Math.floor((i + 5) / 6) * Math.floor((t + 4) / 5) * 16;
    case oo:
      return Math.floor((i + 5) / 6) * Math.floor((t + 5) / 6) * 16;
    case co:
      return Math.floor((i + 7) / 8) * Math.floor((t + 4) / 5) * 16;
    case lo:
      return Math.floor((i + 7) / 8) * Math.floor((t + 5) / 6) * 16;
    case uo:
      return Math.floor((i + 7) / 8) * Math.floor((t + 7) / 8) * 16;
    case ho:
      return Math.floor((i + 9) / 10) * Math.floor((t + 4) / 5) * 16;
    case fo:
      return Math.floor((i + 9) / 10) * Math.floor((t + 5) / 6) * 16;
    case po:
      return Math.floor((i + 9) / 10) * Math.floor((t + 7) / 8) * 16;
    case mo:
      return Math.floor((i + 9) / 10) * Math.floor((t + 9) / 10) * 16;
    case go:
      return Math.floor((i + 11) / 12) * Math.floor((t + 9) / 10) * 16;
    case _o:
      return Math.floor((i + 11) / 12) * Math.floor((t + 11) / 12) * 16;
    // https://registry.khronos.org/webgl/extensions/EXT_texture_compression_bptc/
    case vo:
    case xo:
    case Mo:
      return Math.ceil(i / 4) * Math.ceil(t / 4) * 16;
    // https://registry.khronos.org/webgl/extensions/EXT_texture_compression_rgtc/
    case yo:
    case So:
      return Math.ceil(i / 4) * Math.ceil(t / 4) * 8;
    case Eo:
    case bo:
      return Math.ceil(i / 4) * Math.ceil(t / 4) * 16;
  }
  throw new Error(
    `Unable to determine texture byte length for ${e} format.`
  );
}
function ef(i) {
  switch (i) {
    case Gn:
    case hl:
      return { byteLength: 1, components: 1 };
    case Gr:
    case fl:
    case jr:
      return { byteLength: 2, components: 1 };
    case No:
    case Fo:
      return { byteLength: 2, components: 4 };
    case Li:
    case Uo:
    case bn:
      return { byteLength: 4, components: 1 };
    case dl:
    case pl:
      return { byteLength: 4, components: 3 };
  }
  throw new Error(`Unknown texture type ${i}.`);
}
typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register", { detail: {
  revision: Io
} }));
typeof window < "u" && (window.__THREE__ ? console.warn("WARNING: Multiple instances of Three.js being imported.") : window.__THREE__ = Io);
function Ul() {
  let i = null, t = !1, e = null, n = null;
  function r(s, a) {
    e(s, a), n = i.requestAnimationFrame(r);
  }
  return {
    start: function() {
      t !== !0 && e !== null && (n = i.requestAnimationFrame(r), t = !0);
    },
    stop: function() {
      i.cancelAnimationFrame(n), t = !1;
    },
    setAnimationLoop: function(s) {
      e = s;
    },
    setContext: function(s) {
      i = s;
    }
  };
}
function nf(i) {
  const t = /* @__PURE__ */ new WeakMap();
  function e(o, c) {
    const l = o.array, u = o.usage, f = l.byteLength, d = i.createBuffer();
    i.bindBuffer(c, d), i.bufferData(c, l, u), o.onUploadCallback();
    let p;
    if (l instanceof Float32Array)
      p = i.FLOAT;
    else if (typeof Float16Array < "u" && l instanceof Float16Array)
      p = i.HALF_FLOAT;
    else if (l instanceof Uint16Array)
      o.isFloat16BufferAttribute ? p = i.HALF_FLOAT : p = i.UNSIGNED_SHORT;
    else if (l instanceof Int16Array)
      p = i.SHORT;
    else if (l instanceof Uint32Array)
      p = i.UNSIGNED_INT;
    else if (l instanceof Int32Array)
      p = i.INT;
    else if (l instanceof Int8Array)
      p = i.BYTE;
    else if (l instanceof Uint8Array)
      p = i.UNSIGNED_BYTE;
    else if (l instanceof Uint8ClampedArray)
      p = i.UNSIGNED_BYTE;
    else
      throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: " + l);
    return {
      buffer: d,
      type: p,
      bytesPerElement: l.BYTES_PER_ELEMENT,
      version: o.version,
      size: f
    };
  }
  function n(o, c, l) {
    const u = c.array, f = c.updateRanges;
    if (i.bindBuffer(l, o), f.length === 0)
      i.bufferSubData(l, 0, u);
    else {
      f.sort((p, _) => p.start - _.start);
      let d = 0;
      for (let p = 1; p < f.length; p++) {
        const _ = f[d], y = f[p];
        y.start <= _.start + _.count + 1 ? _.count = Math.max(
          _.count,
          y.start + y.count - _.start
        ) : (++d, f[d] = y);
      }
      f.length = d + 1;
      for (let p = 0, _ = f.length; p < _; p++) {
        const y = f[p];
        i.bufferSubData(
          l,
          y.start * u.BYTES_PER_ELEMENT,
          u,
          y.start,
          y.count
        );
      }
      c.clearUpdateRanges();
    }
    c.onUploadCallback();
  }
  function r(o) {
    return o.isInterleavedBufferAttribute && (o = o.data), t.get(o);
  }
  function s(o) {
    o.isInterleavedBufferAttribute && (o = o.data);
    const c = t.get(o);
    c && (i.deleteBuffer(c.buffer), t.delete(o));
  }
  function a(o, c) {
    if (o.isInterleavedBufferAttribute && (o = o.data), o.isGLBufferAttribute) {
      const u = t.get(o);
      (!u || u.version < o.version) && t.set(o, {
        buffer: o.buffer,
        type: o.type,
        bytesPerElement: o.elementSize,
        version: o.version
      });
      return;
    }
    const l = t.get(o);
    if (l === void 0)
      t.set(o, e(o, c));
    else if (l.version < o.version) {
      if (l.size !== o.array.byteLength)
        throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");
      n(l.buffer, o, c), l.version = o.version;
    }
  }
  return {
    get: r,
    remove: s,
    update: a
  };
}
var rf = `#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`, sf = `#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`, af = `#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`, of = `#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`, cf = `#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`, lf = `#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`, uf = `#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`, hf = `#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`, ff = `#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`, df = `#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`, pf = `vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`, mf = `vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`, gf = `float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`, _f = `#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`, vf = `#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`, xf = `#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`, Mf = `#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`, yf = `#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`, Sf = `#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`, Ef = `#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`, bf = `#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`, Tf = `#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`, Af = `#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`, wf = `#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`, Rf = `#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`, Cf = `vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`, Pf = `#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`, Lf = `#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`, Df = `#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`, If = `#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`, Uf = "gl_FragColor = linearToOutputTexel( gl_FragColor );", Nf = `vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`, Ff = `#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`, Of = `#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`, Bf = `#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`, zf = `#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`, kf = `#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`, Hf = `#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`, Gf = `#ifdef USE_FOG
	varying float vFogDepth;
#endif`, Vf = `#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`, Wf = `#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`, Xf = `#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`, qf = `#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`, Yf = `LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`, $f = `varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`, Kf = `uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`, Zf = `#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`, Jf = `ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`, Qf = `varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`, jf = `BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`, td = `varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`, ed = `PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`, nd = `struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`, id = `
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`, rd = `#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`, sd = `#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`, ad = `#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`, od = `#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`, cd = `#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`, ld = `#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`, ud = `#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`, hd = `#ifdef USE_MAP
	uniform sampler2D map;
#endif`, fd = `#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`, dd = `#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`, pd = `float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`, md = `#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`, gd = `#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`, _d = `#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`, vd = `#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`, xd = `#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`, Md = `#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`, yd = `float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`, Sd = `#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`, Ed = `#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`, bd = `#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`, Td = `#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`, Ad = `#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`, wd = `#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`, Rd = `#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`, Cd = `#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`, Pd = `#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`, Ld = `#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`, Dd = `vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`, Id = `#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`, Ud = `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`, Nd = `#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`, Fd = `#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`, Od = `float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`, Bd = `#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`, zd = `#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		float depth = unpackRGBAToDepth( texture2D( depths, uv ) );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			return step( depth, compare );
		#else
			return step( compare, depth );
		#endif
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow( sampler2D shadow, vec2 uv, float compare ) {
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			float hard_shadow = step( distribution.x, compare );
		#else
			float hard_shadow = step( compare, distribution.x );
		#endif
		if ( hard_shadow != 1.0 ) {
			float distance = compare - distribution.x;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`, kd = `#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`, Hd = `#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`, Gd = `float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`, Vd = `#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`, Wd = `#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`, Xd = `#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`, qd = `#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`, Yd = `float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`, $d = `#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`, Kd = `#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`, Zd = `#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`, Jd = `#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`, Qd = `#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`, jd = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`, tp = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`, ep = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`, np = `#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;
const ip = `varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`, rp = `uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, sp = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`, ap = `#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, op = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`, cp = `uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, lp = `#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`, up = `#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`, hp = `#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`, fp = `#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`, dp = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`, pp = `uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, mp = `uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`, gp = `uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`, _p = `#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`, vp = `uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`, xp = `#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`, Mp = `#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`, yp = `#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`, Sp = `#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`, Ep = `#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`, bp = `#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`, Tp = `#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`, Ap = `#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`, wp = `#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`, Rp = `#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`, Cp = `#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`, Pp = `#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`, Lp = `uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`, Dp = `uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`, Ip = `#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`, Up = `uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`, Np = `uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`, Fp = `uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`, Zt = {
  alphahash_fragment: rf,
  alphahash_pars_fragment: sf,
  alphamap_fragment: af,
  alphamap_pars_fragment: of,
  alphatest_fragment: cf,
  alphatest_pars_fragment: lf,
  aomap_fragment: uf,
  aomap_pars_fragment: hf,
  batching_pars_vertex: ff,
  batching_vertex: df,
  begin_vertex: pf,
  beginnormal_vertex: mf,
  bsdfs: gf,
  iridescence_fragment: _f,
  bumpmap_pars_fragment: vf,
  clipping_planes_fragment: xf,
  clipping_planes_pars_fragment: Mf,
  clipping_planes_pars_vertex: yf,
  clipping_planes_vertex: Sf,
  color_fragment: Ef,
  color_pars_fragment: bf,
  color_pars_vertex: Tf,
  color_vertex: Af,
  common: wf,
  cube_uv_reflection_fragment: Rf,
  defaultnormal_vertex: Cf,
  displacementmap_pars_vertex: Pf,
  displacementmap_vertex: Lf,
  emissivemap_fragment: Df,
  emissivemap_pars_fragment: If,
  colorspace_fragment: Uf,
  colorspace_pars_fragment: Nf,
  envmap_fragment: Ff,
  envmap_common_pars_fragment: Of,
  envmap_pars_fragment: Bf,
  envmap_pars_vertex: zf,
  envmap_physical_pars_fragment: Zf,
  envmap_vertex: kf,
  fog_vertex: Hf,
  fog_pars_vertex: Gf,
  fog_fragment: Vf,
  fog_pars_fragment: Wf,
  gradientmap_pars_fragment: Xf,
  lightmap_pars_fragment: qf,
  lights_lambert_fragment: Yf,
  lights_lambert_pars_fragment: $f,
  lights_pars_begin: Kf,
  lights_toon_fragment: Jf,
  lights_toon_pars_fragment: Qf,
  lights_phong_fragment: jf,
  lights_phong_pars_fragment: td,
  lights_physical_fragment: ed,
  lights_physical_pars_fragment: nd,
  lights_fragment_begin: id,
  lights_fragment_maps: rd,
  lights_fragment_end: sd,
  logdepthbuf_fragment: ad,
  logdepthbuf_pars_fragment: od,
  logdepthbuf_pars_vertex: cd,
  logdepthbuf_vertex: ld,
  map_fragment: ud,
  map_pars_fragment: hd,
  map_particle_fragment: fd,
  map_particle_pars_fragment: dd,
  metalnessmap_fragment: pd,
  metalnessmap_pars_fragment: md,
  morphinstance_vertex: gd,
  morphcolor_vertex: _d,
  morphnormal_vertex: vd,
  morphtarget_pars_vertex: xd,
  morphtarget_vertex: Md,
  normal_fragment_begin: yd,
  normal_fragment_maps: Sd,
  normal_pars_fragment: Ed,
  normal_pars_vertex: bd,
  normal_vertex: Td,
  normalmap_pars_fragment: Ad,
  clearcoat_normal_fragment_begin: wd,
  clearcoat_normal_fragment_maps: Rd,
  clearcoat_pars_fragment: Cd,
  iridescence_pars_fragment: Pd,
  opaque_fragment: Ld,
  packing: Dd,
  premultiplied_alpha_fragment: Id,
  project_vertex: Ud,
  dithering_fragment: Nd,
  dithering_pars_fragment: Fd,
  roughnessmap_fragment: Od,
  roughnessmap_pars_fragment: Bd,
  shadowmap_pars_fragment: zd,
  shadowmap_pars_vertex: kd,
  shadowmap_vertex: Hd,
  shadowmask_pars_fragment: Gd,
  skinbase_vertex: Vd,
  skinning_pars_vertex: Wd,
  skinning_vertex: Xd,
  skinnormal_vertex: qd,
  specularmap_fragment: Yd,
  specularmap_pars_fragment: $d,
  tonemapping_fragment: Kd,
  tonemapping_pars_fragment: Zd,
  transmission_fragment: Jd,
  transmission_pars_fragment: Qd,
  uv_pars_fragment: jd,
  uv_pars_vertex: tp,
  uv_vertex: ep,
  worldpos_vertex: np,
  background_vert: ip,
  background_frag: rp,
  backgroundCube_vert: sp,
  backgroundCube_frag: ap,
  cube_vert: op,
  cube_frag: cp,
  depth_vert: lp,
  depth_frag: up,
  distanceRGBA_vert: hp,
  distanceRGBA_frag: fp,
  equirect_vert: dp,
  equirect_frag: pp,
  linedashed_vert: mp,
  linedashed_frag: gp,
  meshbasic_vert: _p,
  meshbasic_frag: vp,
  meshlambert_vert: xp,
  meshlambert_frag: Mp,
  meshmatcap_vert: yp,
  meshmatcap_frag: Sp,
  meshnormal_vert: Ep,
  meshnormal_frag: bp,
  meshphong_vert: Tp,
  meshphong_frag: Ap,
  meshphysical_vert: wp,
  meshphysical_frag: Rp,
  meshtoon_vert: Cp,
  meshtoon_frag: Pp,
  points_vert: Lp,
  points_frag: Dp,
  shadow_vert: Ip,
  shadow_frag: Up,
  sprite_vert: Np,
  sprite_frag: Fp
}, Ct = {
  common: {
    diffuse: { value: /* @__PURE__ */ new ee(16777215) },
    opacity: { value: 1 },
    map: { value: null },
    mapTransform: { value: /* @__PURE__ */ new Kt() },
    alphaMap: { value: null },
    alphaMapTransform: { value: /* @__PURE__ */ new Kt() },
    alphaTest: { value: 0 }
  },
  specularmap: {
    specularMap: { value: null },
    specularMapTransform: { value: /* @__PURE__ */ new Kt() }
  },
  envmap: {
    envMap: { value: null },
    envMapRotation: { value: /* @__PURE__ */ new Kt() },
    flipEnvMap: { value: -1 },
    reflectivity: { value: 1 },
    // basic, lambert, phong
    ior: { value: 1.5 },
    // physical
    refractionRatio: { value: 0.98 }
    // basic, lambert, phong
  },
  aomap: {
    aoMap: { value: null },
    aoMapIntensity: { value: 1 },
    aoMapTransform: { value: /* @__PURE__ */ new Kt() }
  },
  lightmap: {
    lightMap: { value: null },
    lightMapIntensity: { value: 1 },
    lightMapTransform: { value: /* @__PURE__ */ new Kt() }
  },
  bumpmap: {
    bumpMap: { value: null },
    bumpMapTransform: { value: /* @__PURE__ */ new Kt() },
    bumpScale: { value: 1 }
  },
  normalmap: {
    normalMap: { value: null },
    normalMapTransform: { value: /* @__PURE__ */ new Kt() },
    normalScale: { value: /* @__PURE__ */ new qt(1, 1) }
  },
  displacementmap: {
    displacementMap: { value: null },
    displacementMapTransform: { value: /* @__PURE__ */ new Kt() },
    displacementScale: { value: 1 },
    displacementBias: { value: 0 }
  },
  emissivemap: {
    emissiveMap: { value: null },
    emissiveMapTransform: { value: /* @__PURE__ */ new Kt() }
  },
  metalnessmap: {
    metalnessMap: { value: null },
    metalnessMapTransform: { value: /* @__PURE__ */ new Kt() }
  },
  roughnessmap: {
    roughnessMap: { value: null },
    roughnessMapTransform: { value: /* @__PURE__ */ new Kt() }
  },
  gradientmap: {
    gradientMap: { value: null }
  },
  fog: {
    fogDensity: { value: 25e-5 },
    fogNear: { value: 1 },
    fogFar: { value: 2e3 },
    fogColor: { value: /* @__PURE__ */ new ee(16777215) }
  },
  lights: {
    ambientLightColor: { value: [] },
    lightProbe: { value: [] },
    directionalLights: { value: [], properties: {
      direction: {},
      color: {}
    } },
    directionalLightShadows: { value: [], properties: {
      shadowIntensity: 1,
      shadowBias: {},
      shadowNormalBias: {},
      shadowRadius: {},
      shadowMapSize: {}
    } },
    directionalShadowMap: { value: [] },
    directionalShadowMatrix: { value: [] },
    spotLights: { value: [], properties: {
      color: {},
      position: {},
      direction: {},
      distance: {},
      coneCos: {},
      penumbraCos: {},
      decay: {}
    } },
    spotLightShadows: { value: [], properties: {
      shadowIntensity: 1,
      shadowBias: {},
      shadowNormalBias: {},
      shadowRadius: {},
      shadowMapSize: {}
    } },
    spotLightMap: { value: [] },
    spotShadowMap: { value: [] },
    spotLightMatrix: { value: [] },
    pointLights: { value: [], properties: {
      color: {},
      position: {},
      decay: {},
      distance: {}
    } },
    pointLightShadows: { value: [], properties: {
      shadowIntensity: 1,
      shadowBias: {},
      shadowNormalBias: {},
      shadowRadius: {},
      shadowMapSize: {},
      shadowCameraNear: {},
      shadowCameraFar: {}
    } },
    pointShadowMap: { value: [] },
    pointShadowMatrix: { value: [] },
    hemisphereLights: { value: [], properties: {
      direction: {},
      skyColor: {},
      groundColor: {}
    } },
    // TODO (abelnation): RectAreaLight BRDF data needs to be moved from example to main src
    rectAreaLights: { value: [], properties: {
      color: {},
      position: {},
      width: {},
      height: {}
    } },
    ltc_1: { value: null },
    ltc_2: { value: null }
  },
  points: {
    diffuse: { value: /* @__PURE__ */ new ee(16777215) },
    opacity: { value: 1 },
    size: { value: 1 },
    scale: { value: 1 },
    map: { value: null },
    alphaMap: { value: null },
    alphaMapTransform: { value: /* @__PURE__ */ new Kt() },
    alphaTest: { value: 0 },
    uvTransform: { value: /* @__PURE__ */ new Kt() }
  },
  sprite: {
    diffuse: { value: /* @__PURE__ */ new ee(16777215) },
    opacity: { value: 1 },
    center: { value: /* @__PURE__ */ new qt(0.5, 0.5) },
    rotation: { value: 0 },
    map: { value: null },
    mapTransform: { value: /* @__PURE__ */ new Kt() },
    alphaMap: { value: null },
    alphaMapTransform: { value: /* @__PURE__ */ new Kt() },
    alphaTest: { value: 0 }
  }
}, yn = {
  basic: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.common,
      Ct.specularmap,
      Ct.envmap,
      Ct.aomap,
      Ct.lightmap,
      Ct.fog
    ]),
    vertexShader: Zt.meshbasic_vert,
    fragmentShader: Zt.meshbasic_frag
  },
  lambert: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.common,
      Ct.specularmap,
      Ct.envmap,
      Ct.aomap,
      Ct.lightmap,
      Ct.emissivemap,
      Ct.bumpmap,
      Ct.normalmap,
      Ct.displacementmap,
      Ct.fog,
      Ct.lights,
      {
        emissive: { value: /* @__PURE__ */ new ee(0) }
      }
    ]),
    vertexShader: Zt.meshlambert_vert,
    fragmentShader: Zt.meshlambert_frag
  },
  phong: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.common,
      Ct.specularmap,
      Ct.envmap,
      Ct.aomap,
      Ct.lightmap,
      Ct.emissivemap,
      Ct.bumpmap,
      Ct.normalmap,
      Ct.displacementmap,
      Ct.fog,
      Ct.lights,
      {
        emissive: { value: /* @__PURE__ */ new ee(0) },
        specular: { value: /* @__PURE__ */ new ee(1118481) },
        shininess: { value: 30 }
      }
    ]),
    vertexShader: Zt.meshphong_vert,
    fragmentShader: Zt.meshphong_frag
  },
  standard: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.common,
      Ct.envmap,
      Ct.aomap,
      Ct.lightmap,
      Ct.emissivemap,
      Ct.bumpmap,
      Ct.normalmap,
      Ct.displacementmap,
      Ct.roughnessmap,
      Ct.metalnessmap,
      Ct.fog,
      Ct.lights,
      {
        emissive: { value: /* @__PURE__ */ new ee(0) },
        roughness: { value: 1 },
        metalness: { value: 0 },
        envMapIntensity: { value: 1 }
      }
    ]),
    vertexShader: Zt.meshphysical_vert,
    fragmentShader: Zt.meshphysical_frag
  },
  toon: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.common,
      Ct.aomap,
      Ct.lightmap,
      Ct.emissivemap,
      Ct.bumpmap,
      Ct.normalmap,
      Ct.displacementmap,
      Ct.gradientmap,
      Ct.fog,
      Ct.lights,
      {
        emissive: { value: /* @__PURE__ */ new ee(0) }
      }
    ]),
    vertexShader: Zt.meshtoon_vert,
    fragmentShader: Zt.meshtoon_frag
  },
  matcap: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.common,
      Ct.bumpmap,
      Ct.normalmap,
      Ct.displacementmap,
      Ct.fog,
      {
        matcap: { value: null }
      }
    ]),
    vertexShader: Zt.meshmatcap_vert,
    fragmentShader: Zt.meshmatcap_frag
  },
  points: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.points,
      Ct.fog
    ]),
    vertexShader: Zt.points_vert,
    fragmentShader: Zt.points_frag
  },
  dashed: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.common,
      Ct.fog,
      {
        scale: { value: 1 },
        dashSize: { value: 1 },
        totalSize: { value: 2 }
      }
    ]),
    vertexShader: Zt.linedashed_vert,
    fragmentShader: Zt.linedashed_frag
  },
  depth: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.common,
      Ct.displacementmap
    ]),
    vertexShader: Zt.depth_vert,
    fragmentShader: Zt.depth_frag
  },
  normal: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.common,
      Ct.bumpmap,
      Ct.normalmap,
      Ct.displacementmap,
      {
        opacity: { value: 1 }
      }
    ]),
    vertexShader: Zt.meshnormal_vert,
    fragmentShader: Zt.meshnormal_frag
  },
  sprite: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.sprite,
      Ct.fog
    ]),
    vertexShader: Zt.sprite_vert,
    fragmentShader: Zt.sprite_frag
  },
  background: {
    uniforms: {
      uvTransform: { value: /* @__PURE__ */ new Kt() },
      t2D: { value: null },
      backgroundIntensity: { value: 1 }
    },
    vertexShader: Zt.background_vert,
    fragmentShader: Zt.background_frag
  },
  backgroundCube: {
    uniforms: {
      envMap: { value: null },
      flipEnvMap: { value: -1 },
      backgroundBlurriness: { value: 0 },
      backgroundIntensity: { value: 1 },
      backgroundRotation: { value: /* @__PURE__ */ new Kt() }
    },
    vertexShader: Zt.backgroundCube_vert,
    fragmentShader: Zt.backgroundCube_frag
  },
  cube: {
    uniforms: {
      tCube: { value: null },
      tFlip: { value: -1 },
      opacity: { value: 1 }
    },
    vertexShader: Zt.cube_vert,
    fragmentShader: Zt.cube_frag
  },
  equirect: {
    uniforms: {
      tEquirect: { value: null }
    },
    vertexShader: Zt.equirect_vert,
    fragmentShader: Zt.equirect_frag
  },
  distanceRGBA: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.common,
      Ct.displacementmap,
      {
        referencePosition: { value: /* @__PURE__ */ new W() },
        nearDistance: { value: 1 },
        farDistance: { value: 1e3 }
      }
    ]),
    vertexShader: Zt.distanceRGBA_vert,
    fragmentShader: Zt.distanceRGBA_frag
  },
  shadow: {
    uniforms: /* @__PURE__ */ Fe([
      Ct.lights,
      Ct.fog,
      {
        color: { value: /* @__PURE__ */ new ee(0) },
        opacity: { value: 1 }
      }
    ]),
    vertexShader: Zt.shadow_vert,
    fragmentShader: Zt.shadow_frag
  }
};
yn.physical = {
  uniforms: /* @__PURE__ */ Fe([
    yn.standard.uniforms,
    {
      clearcoat: { value: 0 },
      clearcoatMap: { value: null },
      clearcoatMapTransform: { value: /* @__PURE__ */ new Kt() },
      clearcoatNormalMap: { value: null },
      clearcoatNormalMapTransform: { value: /* @__PURE__ */ new Kt() },
      clearcoatNormalScale: { value: /* @__PURE__ */ new qt(1, 1) },
      clearcoatRoughness: { value: 0 },
      clearcoatRoughnessMap: { value: null },
      clearcoatRoughnessMapTransform: { value: /* @__PURE__ */ new Kt() },
      dispersion: { value: 0 },
      iridescence: { value: 0 },
      iridescenceMap: { value: null },
      iridescenceMapTransform: { value: /* @__PURE__ */ new Kt() },
      iridescenceIOR: { value: 1.3 },
      iridescenceThicknessMinimum: { value: 100 },
      iridescenceThicknessMaximum: { value: 400 },
      iridescenceThicknessMap: { value: null },
      iridescenceThicknessMapTransform: { value: /* @__PURE__ */ new Kt() },
      sheen: { value: 0 },
      sheenColor: { value: /* @__PURE__ */ new ee(0) },
      sheenColorMap: { value: null },
      sheenColorMapTransform: { value: /* @__PURE__ */ new Kt() },
      sheenRoughness: { value: 1 },
      sheenRoughnessMap: { value: null },
      sheenRoughnessMapTransform: { value: /* @__PURE__ */ new Kt() },
      transmission: { value: 0 },
      transmissionMap: { value: null },
      transmissionMapTransform: { value: /* @__PURE__ */ new Kt() },
      transmissionSamplerSize: { value: /* @__PURE__ */ new qt() },
      transmissionSamplerMap: { value: null },
      thickness: { value: 0 },
      thicknessMap: { value: null },
      thicknessMapTransform: { value: /* @__PURE__ */ new Kt() },
      attenuationDistance: { value: 0 },
      attenuationColor: { value: /* @__PURE__ */ new ee(0) },
      specularColor: { value: /* @__PURE__ */ new ee(1, 1, 1) },
      specularColorMap: { value: null },
      specularColorMapTransform: { value: /* @__PURE__ */ new Kt() },
      specularIntensity: { value: 1 },
      specularIntensityMap: { value: null },
      specularIntensityMapTransform: { value: /* @__PURE__ */ new Kt() },
      anisotropyVector: { value: /* @__PURE__ */ new qt() },
      anisotropyMap: { value: null },
      anisotropyMapTransform: { value: /* @__PURE__ */ new Kt() }
    }
  ]),
  vertexShader: Zt.meshphysical_vert,
  fragmentShader: Zt.meshphysical_frag
};
const As = { r: 0, b: 0, g: 0 }, Mi = /* @__PURE__ */ new Vn(), Op = /* @__PURE__ */ new ge();
function Bp(i, t, e, n, r, s, a) {
  const o = new ee(0);
  let c = s === !0 ? 0 : 1, l, u, f = null, d = 0, p = null;
  function _(T) {
    let E = T.isScene === !0 ? T.background : null;
    return E && E.isTexture && (E = (T.backgroundBlurriness > 0 ? e : t).get(E)), E;
  }
  function y(T) {
    let E = !1;
    const h = _(T);
    h === null ? m(o, c) : h && h.isColor && (m(h, 1), E = !0);
    const v = i.xr.getEnvironmentBlendMode();
    v === "additive" ? n.buffers.color.setClear(0, 0, 0, 1, a) : v === "alpha-blend" && n.buffers.color.setClear(0, 0, 0, 0, a), (i.autoClear || E) && (n.buffers.depth.setTest(!0), n.buffers.depth.setMask(!0), n.buffers.color.setMask(!0), i.clear(i.autoClearColor, i.autoClearDepth, i.autoClearStencil));
  }
  function g(T, E) {
    const h = _(E);
    h && (h.isCubeTexture || h.mapping === Ws) ? (u === void 0 && (u = new Se(
      new is(1, 1, 1),
      new sn({
        name: "BackgroundCubeMaterial",
        uniforms: dr(yn.backgroundCube.uniforms),
        vertexShader: yn.backgroundCube.vertexShader,
        fragmentShader: yn.backgroundCube.fragmentShader,
        side: Ve,
        depthTest: !1,
        depthWrite: !1,
        fog: !1,
        allowOverride: !1
      })
    ), u.geometry.deleteAttribute("normal"), u.geometry.deleteAttribute("uv"), u.onBeforeRender = function(v, x, A) {
      this.matrixWorld.copyPosition(A.matrixWorld);
    }, Object.defineProperty(u.material, "envMap", {
      get: function() {
        return this.uniforms.envMap.value;
      }
    }), r.update(u)), Mi.copy(E.backgroundRotation), Mi.x *= -1, Mi.y *= -1, Mi.z *= -1, h.isCubeTexture && h.isRenderTargetTexture === !1 && (Mi.y *= -1, Mi.z *= -1), u.material.uniforms.envMap.value = h, u.material.uniforms.flipEnvMap.value = h.isCubeTexture && h.isRenderTargetTexture === !1 ? -1 : 1, u.material.uniforms.backgroundBlurriness.value = E.backgroundBlurriness, u.material.uniforms.backgroundIntensity.value = E.backgroundIntensity, u.material.uniforms.backgroundRotation.value.setFromMatrix4(Op.makeRotationFromEuler(Mi)), u.material.toneMapped = se.getTransfer(h.colorSpace) !== le, (f !== h || d !== h.version || p !== i.toneMapping) && (u.material.needsUpdate = !0, f = h, d = h.version, p = i.toneMapping), u.layers.enableAll(), T.unshift(u, u.geometry, u.material, 0, 0, null)) : h && h.isTexture && (l === void 0 && (l = new Se(
      new Oi(2, 2),
      new sn({
        name: "BackgroundMaterial",
        uniforms: dr(yn.background.uniforms),
        vertexShader: yn.background.vertexShader,
        fragmentShader: yn.background.fragmentShader,
        side: ci,
        depthTest: !1,
        depthWrite: !1,
        fog: !1,
        allowOverride: !1
      })
    ), l.geometry.deleteAttribute("normal"), Object.defineProperty(l.material, "map", {
      get: function() {
        return this.uniforms.t2D.value;
      }
    }), r.update(l)), l.material.uniforms.t2D.value = h, l.material.uniforms.backgroundIntensity.value = E.backgroundIntensity, l.material.toneMapped = se.getTransfer(h.colorSpace) !== le, h.matrixAutoUpdate === !0 && h.updateMatrix(), l.material.uniforms.uvTransform.value.copy(h.matrix), (f !== h || d !== h.version || p !== i.toneMapping) && (l.material.needsUpdate = !0, f = h, d = h.version, p = i.toneMapping), l.layers.enableAll(), T.unshift(l, l.geometry, l.material, 0, 0, null));
  }
  function m(T, E) {
    T.getRGB(As, Tl(i)), n.buffers.color.setClear(As.r, As.g, As.b, E, a);
  }
  function b() {
    u !== void 0 && (u.geometry.dispose(), u.material.dispose(), u = void 0), l !== void 0 && (l.geometry.dispose(), l.material.dispose(), l = void 0);
  }
  return {
    getClearColor: function() {
      return o;
    },
    setClearColor: function(T, E = 1) {
      o.set(T), c = E, m(o, c);
    },
    getClearAlpha: function() {
      return c;
    },
    setClearAlpha: function(T) {
      c = T, m(o, c);
    },
    render: y,
    addToRenderList: g,
    dispose: b
  };
}
function zp(i, t) {
  const e = i.getParameter(i.MAX_VERTEX_ATTRIBS), n = {}, r = d(null);
  let s = r, a = !1;
  function o(S, R, P, O, D) {
    let N = !1;
    const F = f(O, P, R);
    s !== F && (s = F, l(s.object)), N = p(S, O, P, D), N && _(S, O, P, D), D !== null && t.update(D, i.ELEMENT_ARRAY_BUFFER), (N || a) && (a = !1, E(S, R, P, O), D !== null && i.bindBuffer(i.ELEMENT_ARRAY_BUFFER, t.get(D).buffer));
  }
  function c() {
    return i.createVertexArray();
  }
  function l(S) {
    return i.bindVertexArray(S);
  }
  function u(S) {
    return i.deleteVertexArray(S);
  }
  function f(S, R, P) {
    const O = P.wireframe === !0;
    let D = n[S.id];
    D === void 0 && (D = {}, n[S.id] = D);
    let N = D[R.id];
    N === void 0 && (N = {}, D[R.id] = N);
    let F = N[O];
    return F === void 0 && (F = d(c()), N[O] = F), F;
  }
  function d(S) {
    const R = [], P = [], O = [];
    for (let D = 0; D < e; D++)
      R[D] = 0, P[D] = 0, O[D] = 0;
    return {
      // for backward compatibility on non-VAO support browser
      geometry: null,
      program: null,
      wireframe: !1,
      newAttributes: R,
      enabledAttributes: P,
      attributeDivisors: O,
      object: S,
      attributes: {},
      index: null
    };
  }
  function p(S, R, P, O) {
    const D = s.attributes, N = R.attributes;
    let F = 0;
    const $ = P.getAttributes();
    for (const U in $)
      if ($[U].location >= 0) {
        const G = D[U];
        let B = N[U];
        if (B === void 0 && (U === "instanceMatrix" && S.instanceMatrix && (B = S.instanceMatrix), U === "instanceColor" && S.instanceColor && (B = S.instanceColor)), G === void 0 || G.attribute !== B || B && G.data !== B.data) return !0;
        F++;
      }
    return s.attributesNum !== F || s.index !== O;
  }
  function _(S, R, P, O) {
    const D = {}, N = R.attributes;
    let F = 0;
    const $ = P.getAttributes();
    for (const U in $)
      if ($[U].location >= 0) {
        let G = N[U];
        G === void 0 && (U === "instanceMatrix" && S.instanceMatrix && (G = S.instanceMatrix), U === "instanceColor" && S.instanceColor && (G = S.instanceColor));
        const B = {};
        B.attribute = G, G && G.data && (B.data = G.data), D[U] = B, F++;
      }
    s.attributes = D, s.attributesNum = F, s.index = O;
  }
  function y() {
    const S = s.newAttributes;
    for (let R = 0, P = S.length; R < P; R++)
      S[R] = 0;
  }
  function g(S) {
    m(S, 0);
  }
  function m(S, R) {
    const P = s.newAttributes, O = s.enabledAttributes, D = s.attributeDivisors;
    P[S] = 1, O[S] === 0 && (i.enableVertexAttribArray(S), O[S] = 1), D[S] !== R && (i.vertexAttribDivisor(S, R), D[S] = R);
  }
  function b() {
    const S = s.newAttributes, R = s.enabledAttributes;
    for (let P = 0, O = R.length; P < O; P++)
      R[P] !== S[P] && (i.disableVertexAttribArray(P), R[P] = 0);
  }
  function T(S, R, P, O, D, N, F) {
    F === !0 ? i.vertexAttribIPointer(S, R, P, D, N) : i.vertexAttribPointer(S, R, P, O, D, N);
  }
  function E(S, R, P, O) {
    y();
    const D = O.attributes, N = P.getAttributes(), F = R.defaultAttributeValues;
    for (const $ in N) {
      const U = N[$];
      if (U.location >= 0) {
        let z = D[$];
        if (z === void 0 && ($ === "instanceMatrix" && S.instanceMatrix && (z = S.instanceMatrix), $ === "instanceColor" && S.instanceColor && (z = S.instanceColor)), z !== void 0) {
          const G = z.normalized, B = z.itemSize, X = t.get(z);
          if (X === void 0) continue;
          const q = X.buffer, xt = X.type, Et = X.bytesPerElement, J = xt === i.INT || xt === i.UNSIGNED_INT || z.gpuType === Uo;
          if (z.isInterleavedBufferAttribute) {
            const et = z.data, gt = et.stride, Nt = z.offset;
            if (et.isInstancedInterleavedBuffer) {
              for (let it = 0; it < U.locationSize; it++)
                m(U.location + it, et.meshPerAttribute);
              S.isInstancedMesh !== !0 && O._maxInstanceCount === void 0 && (O._maxInstanceCount = et.meshPerAttribute * et.count);
            } else
              for (let it = 0; it < U.locationSize; it++)
                g(U.location + it);
            i.bindBuffer(i.ARRAY_BUFFER, q);
            for (let it = 0; it < U.locationSize; it++)
              T(
                U.location + it,
                B / U.locationSize,
                xt,
                G,
                gt * Et,
                (Nt + B / U.locationSize * it) * Et,
                J
              );
          } else {
            if (z.isInstancedBufferAttribute) {
              for (let et = 0; et < U.locationSize; et++)
                m(U.location + et, z.meshPerAttribute);
              S.isInstancedMesh !== !0 && O._maxInstanceCount === void 0 && (O._maxInstanceCount = z.meshPerAttribute * z.count);
            } else
              for (let et = 0; et < U.locationSize; et++)
                g(U.location + et);
            i.bindBuffer(i.ARRAY_BUFFER, q);
            for (let et = 0; et < U.locationSize; et++)
              T(
                U.location + et,
                B / U.locationSize,
                xt,
                G,
                B * Et,
                B / U.locationSize * et * Et,
                J
              );
          }
        } else if (F !== void 0) {
          const G = F[$];
          if (G !== void 0)
            switch (G.length) {
              case 2:
                i.vertexAttrib2fv(U.location, G);
                break;
              case 3:
                i.vertexAttrib3fv(U.location, G);
                break;
              case 4:
                i.vertexAttrib4fv(U.location, G);
                break;
              default:
                i.vertexAttrib1fv(U.location, G);
            }
        }
      }
    }
    b();
  }
  function h() {
    A();
    for (const S in n) {
      const R = n[S];
      for (const P in R) {
        const O = R[P];
        for (const D in O)
          u(O[D].object), delete O[D];
        delete R[P];
      }
      delete n[S];
    }
  }
  function v(S) {
    if (n[S.id] === void 0) return;
    const R = n[S.id];
    for (const P in R) {
      const O = R[P];
      for (const D in O)
        u(O[D].object), delete O[D];
      delete R[P];
    }
    delete n[S.id];
  }
  function x(S) {
    for (const R in n) {
      const P = n[R];
      if (P[S.id] === void 0) continue;
      const O = P[S.id];
      for (const D in O)
        u(O[D].object), delete O[D];
      delete P[S.id];
    }
  }
  function A() {
    M(), a = !0, s !== r && (s = r, l(s.object));
  }
  function M() {
    r.geometry = null, r.program = null, r.wireframe = !1;
  }
  return {
    setup: o,
    reset: A,
    resetDefaultState: M,
    dispose: h,
    releaseStatesOfGeometry: v,
    releaseStatesOfProgram: x,
    initAttributes: y,
    enableAttribute: g,
    disableUnusedAttributes: b
  };
}
function kp(i, t, e) {
  let n;
  function r(l) {
    n = l;
  }
  function s(l, u) {
    i.drawArrays(n, l, u), e.update(u, n, 1);
  }
  function a(l, u, f) {
    f !== 0 && (i.drawArraysInstanced(n, l, u, f), e.update(u, n, f));
  }
  function o(l, u, f) {
    if (f === 0) return;
    t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n, l, 0, u, 0, f);
    let p = 0;
    for (let _ = 0; _ < f; _++)
      p += u[_];
    e.update(p, n, 1);
  }
  function c(l, u, f, d) {
    if (f === 0) return;
    const p = t.get("WEBGL_multi_draw");
    if (p === null)
      for (let _ = 0; _ < l.length; _++)
        a(l[_], u[_], d[_]);
    else {
      p.multiDrawArraysInstancedWEBGL(n, l, 0, u, 0, d, 0, f);
      let _ = 0;
      for (let y = 0; y < f; y++)
        _ += u[y] * d[y];
      e.update(_, n, 1);
    }
  }
  this.setMode = r, this.render = s, this.renderInstances = a, this.renderMultiDraw = o, this.renderMultiDrawInstances = c;
}
function Hp(i, t, e, n) {
  let r;
  function s() {
    if (r !== void 0) return r;
    if (t.has("EXT_texture_filter_anisotropic") === !0) {
      const x = t.get("EXT_texture_filter_anisotropic");
      r = i.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
    } else
      r = 0;
    return r;
  }
  function a(x) {
    return !(x !== _n && n.convert(x) !== i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT));
  }
  function o(x) {
    const A = x === jr && (t.has("EXT_color_buffer_half_float") || t.has("EXT_color_buffer_float"));
    return !(x !== Gn && n.convert(x) !== i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE) && // Edge and Chrome Mac < 52 (#9513)
    x !== bn && !A);
  }
  function c(x) {
    if (x === "highp") {
      if (i.getShaderPrecisionFormat(i.VERTEX_SHADER, i.HIGH_FLOAT).precision > 0 && i.getShaderPrecisionFormat(i.FRAGMENT_SHADER, i.HIGH_FLOAT).precision > 0)
        return "highp";
      x = "mediump";
    }
    return x === "mediump" && i.getShaderPrecisionFormat(i.VERTEX_SHADER, i.MEDIUM_FLOAT).precision > 0 && i.getShaderPrecisionFormat(i.FRAGMENT_SHADER, i.MEDIUM_FLOAT).precision > 0 ? "mediump" : "lowp";
  }
  let l = e.precision !== void 0 ? e.precision : "highp";
  const u = c(l);
  u !== l && (console.warn("THREE.WebGLRenderer:", l, "not supported, using", u, "instead."), l = u);
  const f = e.logarithmicDepthBuffer === !0, d = e.reversedDepthBuffer === !0 && t.has("EXT_clip_control"), p = i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS), _ = i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS), y = i.getParameter(i.MAX_TEXTURE_SIZE), g = i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE), m = i.getParameter(i.MAX_VERTEX_ATTRIBS), b = i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS), T = i.getParameter(i.MAX_VARYING_VECTORS), E = i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS), h = _ > 0, v = i.getParameter(i.MAX_SAMPLES);
  return {
    isWebGL2: !0,
    // keeping this for backwards compatibility
    getMaxAnisotropy: s,
    getMaxPrecision: c,
    textureFormatReadable: a,
    textureTypeReadable: o,
    precision: l,
    logarithmicDepthBuffer: f,
    reversedDepthBuffer: d,
    maxTextures: p,
    maxVertexTextures: _,
    maxTextureSize: y,
    maxCubemapSize: g,
    maxAttributes: m,
    maxVertexUniforms: b,
    maxVaryings: T,
    maxFragmentUniforms: E,
    vertexTextures: h,
    maxSamples: v
  };
}
function Gp(i) {
  const t = this;
  let e = null, n = 0, r = !1, s = !1;
  const a = new Ei(), o = new Kt(), c = { value: null, needsUpdate: !1 };
  this.uniform = c, this.numPlanes = 0, this.numIntersection = 0, this.init = function(f, d) {
    const p = f.length !== 0 || d || // enable state of previous frame - the clipping code has to
    // run another frame in order to reset the state:
    n !== 0 || r;
    return r = d, n = f.length, p;
  }, this.beginShadows = function() {
    s = !0, u(null);
  }, this.endShadows = function() {
    s = !1;
  }, this.setGlobalState = function(f, d) {
    e = u(f, d, 0);
  }, this.setState = function(f, d, p) {
    const _ = f.clippingPlanes, y = f.clipIntersection, g = f.clipShadows, m = i.get(f);
    if (!r || _ === null || _.length === 0 || s && !g)
      s ? u(null) : l();
    else {
      const b = s ? 0 : n, T = b * 4;
      let E = m.clippingState || null;
      c.value = E, E = u(_, d, T, p);
      for (let h = 0; h !== T; ++h)
        E[h] = e[h];
      m.clippingState = E, this.numIntersection = y ? this.numPlanes : 0, this.numPlanes += b;
    }
  };
  function l() {
    c.value !== e && (c.value = e, c.needsUpdate = n > 0), t.numPlanes = n, t.numIntersection = 0;
  }
  function u(f, d, p, _) {
    const y = f !== null ? f.length : 0;
    let g = null;
    if (y !== 0) {
      if (g = c.value, _ !== !0 || g === null) {
        const m = p + y * 4, b = d.matrixWorldInverse;
        o.getNormalMatrix(b), (g === null || g.length < m) && (g = new Float32Array(m));
        for (let T = 0, E = p; T !== y; ++T, E += 4)
          a.copy(f[T]).applyMatrix4(b, o), a.normal.toArray(g, E), g[E + 3] = a.constant;
      }
      c.value = g, c.needsUpdate = !0;
    }
    return t.numPlanes = y, t.numIntersection = 0, g;
  }
}
function Vp(i) {
  let t = /* @__PURE__ */ new WeakMap();
  function e(a, o) {
    return o === Ya ? a.mapping = ur : o === $a && (a.mapping = hr), a;
  }
  function n(a) {
    if (a && a.isTexture) {
      const o = a.mapping;
      if (o === Ya || o === $a)
        if (t.has(a)) {
          const c = t.get(a).texture;
          return e(c, a.mapping);
        } else {
          const c = a.image;
          if (c && c.height > 0) {
            const l = new wh(c.height);
            return l.fromEquirectangularTexture(i, a), t.set(a, l), a.addEventListener("dispose", r), e(l.texture, a.mapping);
          } else
            return null;
        }
    }
    return a;
  }
  function r(a) {
    const o = a.target;
    o.removeEventListener("dispose", r);
    const c = t.get(o);
    c !== void 0 && (t.delete(o), c.dispose());
  }
  function s() {
    t = /* @__PURE__ */ new WeakMap();
  }
  return {
    get: n,
    dispose: s
  };
}
const sr = 4, wc = [0.125, 0.215, 0.35, 0.446, 0.526, 0.582], wi = 20, Ra = /* @__PURE__ */ new jh(), Rc = /* @__PURE__ */ new ee();
let Ca = null, Pa = 0, La = 0, Da = !1;
const bi = (1 + Math.sqrt(5)) / 2, er = 1 / bi, Cc = [
  /* @__PURE__ */ new W(-bi, er, 0),
  /* @__PURE__ */ new W(bi, er, 0),
  /* @__PURE__ */ new W(-er, 0, bi),
  /* @__PURE__ */ new W(er, 0, bi),
  /* @__PURE__ */ new W(0, bi, -er),
  /* @__PURE__ */ new W(0, bi, er),
  /* @__PURE__ */ new W(-1, 1, -1),
  /* @__PURE__ */ new W(1, 1, -1),
  /* @__PURE__ */ new W(-1, 1, 1),
  /* @__PURE__ */ new W(1, 1, 1)
], Wp = /* @__PURE__ */ new W();
class Pc {
  /**
   * Constructs a new PMREM generator.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   */
  constructor(t) {
    this._renderer = t, this._pingPongRenderTarget = null, this._lodMax = 0, this._cubeSize = 0, this._lodPlanes = [], this._sizeLods = [], this._sigmas = [], this._blurMaterial = null, this._cubemapMaterial = null, this._equirectMaterial = null, this._compileMaterial(this._blurMaterial);
  }
  /**
   * Generates a PMREM from a supplied Scene, which can be faster than using an
   * image if networking bandwidth is low. Optional sigma specifies a blur radius
   * in radians to be applied to the scene before PMREM generation. Optional near
   * and far planes ensure the scene is rendered in its entirety.
   *
   * @param {Scene} scene - The scene to be captured.
   * @param {number} [sigma=0] - The blur radius in radians.
   * @param {number} [near=0.1] - The near plane distance.
   * @param {number} [far=100] - The far plane distance.
   * @param {Object} [options={}] - The configuration options.
   * @param {number} [options.size=256] - The texture size of the PMREM.
   * @param {Vector3} [options.renderTarget=origin] - The position of the internal cube camera that renders the scene.
   * @return {WebGLRenderTarget} The resulting PMREM.
   */
  fromScene(t, e = 0, n = 0.1, r = 100, s = {}) {
    const {
      size: a = 256,
      position: o = Wp
    } = s;
    Ca = this._renderer.getRenderTarget(), Pa = this._renderer.getActiveCubeFace(), La = this._renderer.getActiveMipmapLevel(), Da = this._renderer.xr.enabled, this._renderer.xr.enabled = !1, this._setSize(a);
    const c = this._allocateTargets();
    return c.depthBuffer = !0, this._sceneToCubeUV(t, n, r, c, o), e > 0 && this._blur(c, 0, 0, e), this._applyPMREM(c), this._cleanup(c), c;
  }
  /**
   * Generates a PMREM from an equirectangular texture, which can be either LDR
   * or HDR. The ideal input image size is 1k (1024 x 512),
   * as this matches best with the 256 x 256 cubemap output.
   *
   * @param {Texture} equirectangular - The equirectangular texture to be converted.
   * @param {?WebGLRenderTarget} [renderTarget=null] - The render target to use.
   * @return {WebGLRenderTarget} The resulting PMREM.
   */
  fromEquirectangular(t, e = null) {
    return this._fromTexture(t, e);
  }
  /**
   * Generates a PMREM from an cubemap texture, which can be either LDR
   * or HDR. The ideal input cube size is 256 x 256,
   * as this matches best with the 256 x 256 cubemap output.
   *
   * @param {Texture} cubemap - The cubemap texture to be converted.
   * @param {?WebGLRenderTarget} [renderTarget=null] - The render target to use.
   * @return {WebGLRenderTarget} The resulting PMREM.
   */
  fromCubemap(t, e = null) {
    return this._fromTexture(t, e);
  }
  /**
   * Pre-compiles the cubemap shader. You can get faster start-up by invoking this method during
   * your texture's network fetch for increased concurrency.
   */
  compileCubemapShader() {
    this._cubemapMaterial === null && (this._cubemapMaterial = Ic(), this._compileMaterial(this._cubemapMaterial));
  }
  /**
   * Pre-compiles the equirectangular shader. You can get faster start-up by invoking this method during
   * your texture's network fetch for increased concurrency.
   */
  compileEquirectangularShader() {
    this._equirectMaterial === null && (this._equirectMaterial = Dc(), this._compileMaterial(this._equirectMaterial));
  }
  /**
   * Disposes of the PMREMGenerator's internal memory. Note that PMREMGenerator is a static class,
   * so you should not need more than one PMREMGenerator object. If you do, calling dispose() on
   * one of them will cause any others to also become unusable.
   */
  dispose() {
    this._dispose(), this._cubemapMaterial !== null && this._cubemapMaterial.dispose(), this._equirectMaterial !== null && this._equirectMaterial.dispose();
  }
  // private interface
  _setSize(t) {
    this._lodMax = Math.floor(Math.log2(t)), this._cubeSize = Math.pow(2, this._lodMax);
  }
  _dispose() {
    this._blurMaterial !== null && this._blurMaterial.dispose(), this._pingPongRenderTarget !== null && this._pingPongRenderTarget.dispose();
    for (let t = 0; t < this._lodPlanes.length; t++)
      this._lodPlanes[t].dispose();
  }
  _cleanup(t) {
    this._renderer.setRenderTarget(Ca, Pa, La), this._renderer.xr.enabled = Da, t.scissorTest = !1, ws(t, 0, 0, t.width, t.height);
  }
  _fromTexture(t, e) {
    t.mapping === ur || t.mapping === hr ? this._setSize(t.image.length === 0 ? 16 : t.image[0].width || t.image[0].image.width) : this._setSize(t.image.width / 4), Ca = this._renderer.getRenderTarget(), Pa = this._renderer.getActiveCubeFace(), La = this._renderer.getActiveMipmapLevel(), Da = this._renderer.xr.enabled, this._renderer.xr.enabled = !1;
    const n = e || this._allocateTargets();
    return this._textureToCubeUV(t, n), this._applyPMREM(n), this._cleanup(n), n;
  }
  _allocateTargets() {
    const t = 3 * Math.max(this._cubeSize, 112), e = 4 * this._cubeSize, n = {
      magFilter: En,
      minFilter: En,
      generateMipmaps: !1,
      type: jr,
      format: _n,
      colorSpace: fr,
      depthBuffer: !1
    }, r = Lc(t, e, n);
    if (this._pingPongRenderTarget === null || this._pingPongRenderTarget.width !== t || this._pingPongRenderTarget.height !== e) {
      this._pingPongRenderTarget !== null && this._dispose(), this._pingPongRenderTarget = Lc(t, e, n);
      const { _lodMax: s } = this;
      ({ sizeLods: this._sizeLods, lodPlanes: this._lodPlanes, sigmas: this._sigmas } = Xp(s)), this._blurMaterial = qp(s, t, e);
    }
    return r;
  }
  _compileMaterial(t) {
    const e = new Se(this._lodPlanes[0], t);
    this._renderer.compile(e, Ra);
  }
  _sceneToCubeUV(t, e, n, r, s) {
    const c = new en(90, 1, e, n), l = [1, -1, 1, 1, 1, 1], u = [1, 1, 1, -1, -1, -1], f = this._renderer, d = f.autoClear, p = f.toneMapping;
    f.getClearColor(Rc), f.toneMapping = oi, f.autoClear = !1, f.state.buffers.depth.getReversed() && (f.setRenderTarget(r), f.clearDepth(), f.setRenderTarget(null));
    const y = new Ii({
      name: "PMREM.Background",
      side: Ve,
      depthWrite: !1,
      depthTest: !1
    }), g = new Se(new is(), y);
    let m = !1;
    const b = t.background;
    b ? b.isColor && (y.color.copy(b), t.background = null, m = !0) : (y.color.copy(Rc), m = !0);
    for (let T = 0; T < 6; T++) {
      const E = T % 3;
      E === 0 ? (c.up.set(0, l[T], 0), c.position.set(s.x, s.y, s.z), c.lookAt(s.x + u[T], s.y, s.z)) : E === 1 ? (c.up.set(0, 0, l[T]), c.position.set(s.x, s.y, s.z), c.lookAt(s.x, s.y + u[T], s.z)) : (c.up.set(0, l[T], 0), c.position.set(s.x, s.y, s.z), c.lookAt(s.x, s.y, s.z + u[T]));
      const h = this._cubeSize;
      ws(r, E * h, T > 2 ? h : 0, h, h), f.setRenderTarget(r), m && f.render(g, c), f.render(t, c);
    }
    g.geometry.dispose(), g.material.dispose(), f.toneMapping = p, f.autoClear = d, t.background = b;
  }
  _textureToCubeUV(t, e) {
    const n = this._renderer, r = t.mapping === ur || t.mapping === hr;
    r ? (this._cubemapMaterial === null && (this._cubemapMaterial = Ic()), this._cubemapMaterial.uniforms.flipEnvMap.value = t.isRenderTargetTexture === !1 ? -1 : 1) : this._equirectMaterial === null && (this._equirectMaterial = Dc());
    const s = r ? this._cubemapMaterial : this._equirectMaterial, a = new Se(this._lodPlanes[0], s), o = s.uniforms;
    o.envMap.value = t;
    const c = this._cubeSize;
    ws(e, 0, 0, 3 * c, 2 * c), n.setRenderTarget(e), n.render(a, Ra);
  }
  _applyPMREM(t) {
    const e = this._renderer, n = e.autoClear;
    e.autoClear = !1;
    const r = this._lodPlanes.length;
    for (let s = 1; s < r; s++) {
      const a = Math.sqrt(this._sigmas[s] * this._sigmas[s] - this._sigmas[s - 1] * this._sigmas[s - 1]), o = Cc[(r - s - 1) % Cc.length];
      this._blur(t, s - 1, s, a, o);
    }
    e.autoClear = n;
  }
  /**
   * This is a two-pass Gaussian blur for a cubemap. Normally this is done
   * vertically and horizontally, but this breaks down on a cube. Here we apply
   * the blur latitudinally (around the poles), and then longitudinally (towards
   * the poles) to approximate the orthogonally-separable blur. It is least
   * accurate at the poles, but still does a decent job.
   *
   * @private
   * @param {WebGLRenderTarget} cubeUVRenderTarget
   * @param {number} lodIn
   * @param {number} lodOut
   * @param {number} sigma
   * @param {Vector3} [poleAxis]
   */
  _blur(t, e, n, r, s) {
    const a = this._pingPongRenderTarget;
    this._halfBlur(
      t,
      a,
      e,
      n,
      r,
      "latitudinal",
      s
    ), this._halfBlur(
      a,
      t,
      n,
      n,
      r,
      "longitudinal",
      s
    );
  }
  _halfBlur(t, e, n, r, s, a, o) {
    const c = this._renderer, l = this._blurMaterial;
    a !== "latitudinal" && a !== "longitudinal" && console.error(
      "blur direction must be either latitudinal or longitudinal!"
    );
    const u = 3, f = new Se(this._lodPlanes[r], l), d = l.uniforms, p = this._sizeLods[n] - 1, _ = isFinite(s) ? Math.PI / (2 * p) : 2 * Math.PI / (2 * wi - 1), y = s / _, g = isFinite(s) ? 1 + Math.floor(u * y) : wi;
    g > wi && console.warn(`sigmaRadians, ${s}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${wi}`);
    const m = [];
    let b = 0;
    for (let x = 0; x < wi; ++x) {
      const A = x / y, M = Math.exp(-A * A / 2);
      m.push(M), x === 0 ? b += M : x < g && (b += 2 * M);
    }
    for (let x = 0; x < m.length; x++)
      m[x] = m[x] / b;
    d.envMap.value = t.texture, d.samples.value = g, d.weights.value = m, d.latitudinal.value = a === "latitudinal", o && (d.poleAxis.value = o);
    const { _lodMax: T } = this;
    d.dTheta.value = _, d.mipInt.value = T - n;
    const E = this._sizeLods[r], h = 3 * E * (r > T - sr ? r - T + sr : 0), v = 4 * (this._cubeSize - E);
    ws(e, h, v, 3 * E, 2 * E), c.setRenderTarget(e), c.render(f, Ra);
  }
}
function Xp(i) {
  const t = [], e = [], n = [];
  let r = i;
  const s = i - sr + 1 + wc.length;
  for (let a = 0; a < s; a++) {
    const o = Math.pow(2, r);
    e.push(o);
    let c = 1 / o;
    a > i - sr ? c = wc[a - i + sr - 1] : a === 0 && (c = 0), n.push(c);
    const l = 1 / (o - 2), u = -l, f = 1 + l, d = [u, u, f, u, f, f, u, u, f, f, u, f], p = 6, _ = 6, y = 3, g = 2, m = 1, b = new Float32Array(y * _ * p), T = new Float32Array(g * _ * p), E = new Float32Array(m * _ * p);
    for (let v = 0; v < p; v++) {
      const x = v % 3 * 2 / 3 - 1, A = v > 2 ? 0 : -1, M = [
        x,
        A,
        0,
        x + 2 / 3,
        A,
        0,
        x + 2 / 3,
        A + 1,
        0,
        x,
        A,
        0,
        x + 2 / 3,
        A + 1,
        0,
        x,
        A + 1,
        0
      ];
      b.set(M, y * _ * v), T.set(d, g * _ * v);
      const S = [v, v, v, v, v, v];
      E.set(S, m * _ * v);
    }
    const h = new an();
    h.setAttribute("position", new rn(b, y)), h.setAttribute("uv", new rn(T, g)), h.setAttribute("faceIndex", new rn(E, m)), t.push(h), r > sr && r--;
  }
  return { lodPlanes: t, sizeLods: e, sigmas: n };
}
function Lc(i, t, e) {
  const n = new Di(i, t, e);
  return n.texture.mapping = Ws, n.texture.name = "PMREM.cubeUv", n.scissorTest = !0, n;
}
function ws(i, t, e, n, r) {
  i.viewport.set(t, e, n, r), i.scissor.set(t, e, n, r);
}
function qp(i, t, e) {
  const n = new Float32Array(wi), r = new W(0, 1, 0);
  return new sn({
    name: "SphericalGaussianBlur",
    defines: {
      n: wi,
      CUBEUV_TEXEL_WIDTH: 1 / t,
      CUBEUV_TEXEL_HEIGHT: 1 / e,
      CUBEUV_MAX_MIP: `${i}.0`
    },
    uniforms: {
      envMap: { value: null },
      samples: { value: 1 },
      weights: { value: n },
      latitudinal: { value: !1 },
      dTheta: { value: 0 },
      mipInt: { value: 0 },
      poleAxis: { value: r }
    },
    vertexShader: Wo(),
    fragmentShader: (
      /* glsl */
      `

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`
    ),
    blending: ai,
    depthTest: !1,
    depthWrite: !1
  });
}
function Dc() {
  return new sn({
    name: "EquirectangularToCubeUV",
    uniforms: {
      envMap: { value: null }
    },
    vertexShader: Wo(),
    fragmentShader: (
      /* glsl */
      `

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`
    ),
    blending: ai,
    depthTest: !1,
    depthWrite: !1
  });
}
function Ic() {
  return new sn({
    name: "CubemapToCubeUV",
    uniforms: {
      envMap: { value: null },
      flipEnvMap: { value: -1 }
    },
    vertexShader: Wo(),
    fragmentShader: (
      /* glsl */
      `

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`
    ),
    blending: ai,
    depthTest: !1,
    depthWrite: !1
  });
}
function Wo() {
  return (
    /* glsl */
    `

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`
  );
}
function Yp(i) {
  let t = /* @__PURE__ */ new WeakMap(), e = null;
  function n(o) {
    if (o && o.isTexture) {
      const c = o.mapping, l = c === Ya || c === $a, u = c === ur || c === hr;
      if (l || u) {
        let f = t.get(o);
        const d = f !== void 0 ? f.texture.pmremVersion : 0;
        if (o.isRenderTargetTexture && o.pmremVersion !== d)
          return e === null && (e = new Pc(i)), f = l ? e.fromEquirectangular(o, f) : e.fromCubemap(o, f), f.texture.pmremVersion = o.pmremVersion, t.set(o, f), f.texture;
        if (f !== void 0)
          return f.texture;
        {
          const p = o.image;
          return l && p && p.height > 0 || u && p && r(p) ? (e === null && (e = new Pc(i)), f = l ? e.fromEquirectangular(o) : e.fromCubemap(o), f.texture.pmremVersion = o.pmremVersion, t.set(o, f), o.addEventListener("dispose", s), f.texture) : null;
        }
      }
    }
    return o;
  }
  function r(o) {
    let c = 0;
    const l = 6;
    for (let u = 0; u < l; u++)
      o[u] !== void 0 && c++;
    return c === l;
  }
  function s(o) {
    const c = o.target;
    c.removeEventListener("dispose", s);
    const l = t.get(c);
    l !== void 0 && (t.delete(c), l.dispose());
  }
  function a() {
    t = /* @__PURE__ */ new WeakMap(), e !== null && (e.dispose(), e = null);
  }
  return {
    get: n,
    dispose: a
  };
}
function $p(i) {
  const t = {};
  function e(n) {
    if (t[n] !== void 0)
      return t[n];
    let r;
    switch (n) {
      case "WEBGL_depth_texture":
        r = i.getExtension("WEBGL_depth_texture") || i.getExtension("MOZ_WEBGL_depth_texture") || i.getExtension("WEBKIT_WEBGL_depth_texture");
        break;
      case "EXT_texture_filter_anisotropic":
        r = i.getExtension("EXT_texture_filter_anisotropic") || i.getExtension("MOZ_EXT_texture_filter_anisotropic") || i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
        break;
      case "WEBGL_compressed_texture_s3tc":
        r = i.getExtension("WEBGL_compressed_texture_s3tc") || i.getExtension("MOZ_WEBGL_compressed_texture_s3tc") || i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");
        break;
      case "WEBGL_compressed_texture_pvrtc":
        r = i.getExtension("WEBGL_compressed_texture_pvrtc") || i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");
        break;
      default:
        r = i.getExtension(n);
    }
    return t[n] = r, r;
  }
  return {
    has: function(n) {
      return e(n) !== null;
    },
    init: function() {
      e("EXT_color_buffer_float"), e("WEBGL_clip_cull_distance"), e("OES_texture_float_linear"), e("EXT_color_buffer_half_float"), e("WEBGL_multisampled_render_to_texture"), e("WEBGL_render_shared_exponent");
    },
    get: function(n) {
      const r = e(n);
      return r === null && qr("THREE.WebGLRenderer: " + n + " extension not supported."), r;
    }
  };
}
function Kp(i, t, e, n) {
  const r = {}, s = /* @__PURE__ */ new WeakMap();
  function a(f) {
    const d = f.target;
    d.index !== null && t.remove(d.index);
    for (const _ in d.attributes)
      t.remove(d.attributes[_]);
    d.removeEventListener("dispose", a), delete r[d.id];
    const p = s.get(d);
    p && (t.remove(p), s.delete(d)), n.releaseStatesOfGeometry(d), d.isInstancedBufferGeometry === !0 && delete d._maxInstanceCount, e.memory.geometries--;
  }
  function o(f, d) {
    return r[d.id] === !0 || (d.addEventListener("dispose", a), r[d.id] = !0, e.memory.geometries++), d;
  }
  function c(f) {
    const d = f.attributes;
    for (const p in d)
      t.update(d[p], i.ARRAY_BUFFER);
  }
  function l(f) {
    const d = [], p = f.index, _ = f.attributes.position;
    let y = 0;
    if (p !== null) {
      const b = p.array;
      y = p.version;
      for (let T = 0, E = b.length; T < E; T += 3) {
        const h = b[T + 0], v = b[T + 1], x = b[T + 2];
        d.push(h, v, v, x, x, h);
      }
    } else if (_ !== void 0) {
      const b = _.array;
      y = _.version;
      for (let T = 0, E = b.length / 3 - 1; T < E; T += 3) {
        const h = T + 0, v = T + 1, x = T + 2;
        d.push(h, v, v, x, x, h);
      }
    } else
      return;
    const g = new (xl(d) ? bl : El)(d, 1);
    g.version = y;
    const m = s.get(f);
    m && t.remove(m), s.set(f, g);
  }
  function u(f) {
    const d = s.get(f);
    if (d) {
      const p = f.index;
      p !== null && d.version < p.version && l(f);
    } else
      l(f);
    return s.get(f);
  }
  return {
    get: o,
    update: c,
    getWireframeAttribute: u
  };
}
function Zp(i, t, e) {
  let n;
  function r(d) {
    n = d;
  }
  let s, a;
  function o(d) {
    s = d.type, a = d.bytesPerElement;
  }
  function c(d, p) {
    i.drawElements(n, p, s, d * a), e.update(p, n, 1);
  }
  function l(d, p, _) {
    _ !== 0 && (i.drawElementsInstanced(n, p, s, d * a, _), e.update(p, n, _));
  }
  function u(d, p, _) {
    if (_ === 0) return;
    t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n, p, 0, s, d, 0, _);
    let g = 0;
    for (let m = 0; m < _; m++)
      g += p[m];
    e.update(g, n, 1);
  }
  function f(d, p, _, y) {
    if (_ === 0) return;
    const g = t.get("WEBGL_multi_draw");
    if (g === null)
      for (let m = 0; m < d.length; m++)
        l(d[m] / a, p[m], y[m]);
    else {
      g.multiDrawElementsInstancedWEBGL(n, p, 0, s, d, 0, y, 0, _);
      let m = 0;
      for (let b = 0; b < _; b++)
        m += p[b] * y[b];
      e.update(m, n, 1);
    }
  }
  this.setMode = r, this.setIndex = o, this.render = c, this.renderInstances = l, this.renderMultiDraw = u, this.renderMultiDrawInstances = f;
}
function Jp(i) {
  const t = {
    geometries: 0,
    textures: 0
  }, e = {
    frame: 0,
    calls: 0,
    triangles: 0,
    points: 0,
    lines: 0
  };
  function n(s, a, o) {
    switch (e.calls++, a) {
      case i.TRIANGLES:
        e.triangles += o * (s / 3);
        break;
      case i.LINES:
        e.lines += o * (s / 2);
        break;
      case i.LINE_STRIP:
        e.lines += o * (s - 1);
        break;
      case i.LINE_LOOP:
        e.lines += o * s;
        break;
      case i.POINTS:
        e.points += o * s;
        break;
      default:
        console.error("THREE.WebGLInfo: Unknown draw mode:", a);
        break;
    }
  }
  function r() {
    e.calls = 0, e.triangles = 0, e.points = 0, e.lines = 0;
  }
  return {
    memory: t,
    render: e,
    programs: null,
    autoReset: !0,
    reset: r,
    update: n
  };
}
function Qp(i, t, e) {
  const n = /* @__PURE__ */ new WeakMap(), r = new xe();
  function s(a, o, c) {
    const l = a.morphTargetInfluences, u = o.morphAttributes.position || o.morphAttributes.normal || o.morphAttributes.color, f = u !== void 0 ? u.length : 0;
    let d = n.get(o);
    if (d === void 0 || d.count !== f) {
      let M = function() {
        x.dispose(), n.delete(o), o.removeEventListener("dispose", M);
      };
      d !== void 0 && d.texture.dispose();
      const p = o.morphAttributes.position !== void 0, _ = o.morphAttributes.normal !== void 0, y = o.morphAttributes.color !== void 0, g = o.morphAttributes.position || [], m = o.morphAttributes.normal || [], b = o.morphAttributes.color || [];
      let T = 0;
      p === !0 && (T = 1), _ === !0 && (T = 2), y === !0 && (T = 3);
      let E = o.attributes.position.count * T, h = 1;
      E > t.maxTextureSize && (h = Math.ceil(E / t.maxTextureSize), E = t.maxTextureSize);
      const v = new Float32Array(E * h * 4 * f), x = new Ml(v, E, h, f);
      x.type = bn, x.needsUpdate = !0;
      const A = T * 4;
      for (let S = 0; S < f; S++) {
        const R = g[S], P = m[S], O = b[S], D = E * h * 4 * S;
        for (let N = 0; N < R.count; N++) {
          const F = N * A;
          p === !0 && (r.fromBufferAttribute(R, N), v[D + F + 0] = r.x, v[D + F + 1] = r.y, v[D + F + 2] = r.z, v[D + F + 3] = 0), _ === !0 && (r.fromBufferAttribute(P, N), v[D + F + 4] = r.x, v[D + F + 5] = r.y, v[D + F + 6] = r.z, v[D + F + 7] = 0), y === !0 && (r.fromBufferAttribute(O, N), v[D + F + 8] = r.x, v[D + F + 9] = r.y, v[D + F + 10] = r.z, v[D + F + 11] = O.itemSize === 4 ? r.w : 1);
        }
      }
      d = {
        count: f,
        texture: x,
        size: new qt(E, h)
      }, n.set(o, d), o.addEventListener("dispose", M);
    }
    if (a.isInstancedMesh === !0 && a.morphTexture !== null)
      c.getUniforms().setValue(i, "morphTexture", a.morphTexture, e);
    else {
      let p = 0;
      for (let y = 0; y < l.length; y++)
        p += l[y];
      const _ = o.morphTargetsRelative ? 1 : 1 - p;
      c.getUniforms().setValue(i, "morphTargetBaseInfluence", _), c.getUniforms().setValue(i, "morphTargetInfluences", l);
    }
    c.getUniforms().setValue(i, "morphTargetsTexture", d.texture, e), c.getUniforms().setValue(i, "morphTargetsTextureSize", d.size);
  }
  return {
    update: s
  };
}
function jp(i, t, e, n) {
  let r = /* @__PURE__ */ new WeakMap();
  function s(c) {
    const l = n.render.frame, u = c.geometry, f = t.get(c, u);
    if (r.get(f) !== l && (t.update(f), r.set(f, l)), c.isInstancedMesh && (c.hasEventListener("dispose", o) === !1 && c.addEventListener("dispose", o), r.get(c) !== l && (e.update(c.instanceMatrix, i.ARRAY_BUFFER), c.instanceColor !== null && e.update(c.instanceColor, i.ARRAY_BUFFER), r.set(c, l))), c.isSkinnedMesh) {
      const d = c.skeleton;
      r.get(d) !== l && (d.update(), r.set(d, l));
    }
    return f;
  }
  function a() {
    r = /* @__PURE__ */ new WeakMap();
  }
  function o(c) {
    const l = c.target;
    l.removeEventListener("dispose", o), e.remove(l.instanceMatrix), l.instanceColor !== null && e.remove(l.instanceColor);
  }
  return {
    update: s,
    dispose: a
  };
}
const Nl = /* @__PURE__ */ new Ue(), Uc = /* @__PURE__ */ new Pl(1, 1), Fl = /* @__PURE__ */ new Ml(), Ol = /* @__PURE__ */ new lh(), Bl = /* @__PURE__ */ new wl(), Nc = [], Fc = [], Oc = new Float32Array(16), Bc = new Float32Array(9), zc = new Float32Array(4);
function Mr(i, t, e) {
  const n = i[0];
  if (n <= 0 || n > 0) return i;
  const r = t * e;
  let s = Nc[r];
  if (s === void 0 && (s = new Float32Array(r), Nc[r] = s), t !== 0) {
    n.toArray(s, 0);
    for (let a = 1, o = 0; a !== t; ++a)
      o += e, i[a].toArray(s, o);
  }
  return s;
}
function be(i, t) {
  if (i.length !== t.length) return !1;
  for (let e = 0, n = i.length; e < n; e++)
    if (i[e] !== t[e]) return !1;
  return !0;
}
function Te(i, t) {
  for (let e = 0, n = t.length; e < n; e++)
    i[e] = t[e];
}
function $s(i, t) {
  let e = Fc[t];
  e === void 0 && (e = new Int32Array(t), Fc[t] = e);
  for (let n = 0; n !== t; ++n)
    e[n] = i.allocateTextureUnit();
  return e;
}
function t0(i, t) {
  const e = this.cache;
  e[0] !== t && (i.uniform1f(this.addr, t), e[0] = t);
}
function e0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y) && (i.uniform2f(this.addr, t.x, t.y), e[0] = t.x, e[1] = t.y);
  else {
    if (be(e, t)) return;
    i.uniform2fv(this.addr, t), Te(e, t);
  }
}
function n0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z) && (i.uniform3f(this.addr, t.x, t.y, t.z), e[0] = t.x, e[1] = t.y, e[2] = t.z);
  else if (t.r !== void 0)
    (e[0] !== t.r || e[1] !== t.g || e[2] !== t.b) && (i.uniform3f(this.addr, t.r, t.g, t.b), e[0] = t.r, e[1] = t.g, e[2] = t.b);
  else {
    if (be(e, t)) return;
    i.uniform3fv(this.addr, t), Te(e, t);
  }
}
function i0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z || e[3] !== t.w) && (i.uniform4f(this.addr, t.x, t.y, t.z, t.w), e[0] = t.x, e[1] = t.y, e[2] = t.z, e[3] = t.w);
  else {
    if (be(e, t)) return;
    i.uniform4fv(this.addr, t), Te(e, t);
  }
}
function r0(i, t) {
  const e = this.cache, n = t.elements;
  if (n === void 0) {
    if (be(e, t)) return;
    i.uniformMatrix2fv(this.addr, !1, t), Te(e, t);
  } else {
    if (be(e, n)) return;
    zc.set(n), i.uniformMatrix2fv(this.addr, !1, zc), Te(e, n);
  }
}
function s0(i, t) {
  const e = this.cache, n = t.elements;
  if (n === void 0) {
    if (be(e, t)) return;
    i.uniformMatrix3fv(this.addr, !1, t), Te(e, t);
  } else {
    if (be(e, n)) return;
    Bc.set(n), i.uniformMatrix3fv(this.addr, !1, Bc), Te(e, n);
  }
}
function a0(i, t) {
  const e = this.cache, n = t.elements;
  if (n === void 0) {
    if (be(e, t)) return;
    i.uniformMatrix4fv(this.addr, !1, t), Te(e, t);
  } else {
    if (be(e, n)) return;
    Oc.set(n), i.uniformMatrix4fv(this.addr, !1, Oc), Te(e, n);
  }
}
function o0(i, t) {
  const e = this.cache;
  e[0] !== t && (i.uniform1i(this.addr, t), e[0] = t);
}
function c0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y) && (i.uniform2i(this.addr, t.x, t.y), e[0] = t.x, e[1] = t.y);
  else {
    if (be(e, t)) return;
    i.uniform2iv(this.addr, t), Te(e, t);
  }
}
function l0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z) && (i.uniform3i(this.addr, t.x, t.y, t.z), e[0] = t.x, e[1] = t.y, e[2] = t.z);
  else {
    if (be(e, t)) return;
    i.uniform3iv(this.addr, t), Te(e, t);
  }
}
function u0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z || e[3] !== t.w) && (i.uniform4i(this.addr, t.x, t.y, t.z, t.w), e[0] = t.x, e[1] = t.y, e[2] = t.z, e[3] = t.w);
  else {
    if (be(e, t)) return;
    i.uniform4iv(this.addr, t), Te(e, t);
  }
}
function h0(i, t) {
  const e = this.cache;
  e[0] !== t && (i.uniform1ui(this.addr, t), e[0] = t);
}
function f0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y) && (i.uniform2ui(this.addr, t.x, t.y), e[0] = t.x, e[1] = t.y);
  else {
    if (be(e, t)) return;
    i.uniform2uiv(this.addr, t), Te(e, t);
  }
}
function d0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z) && (i.uniform3ui(this.addr, t.x, t.y, t.z), e[0] = t.x, e[1] = t.y, e[2] = t.z);
  else {
    if (be(e, t)) return;
    i.uniform3uiv(this.addr, t), Te(e, t);
  }
}
function p0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z || e[3] !== t.w) && (i.uniform4ui(this.addr, t.x, t.y, t.z, t.w), e[0] = t.x, e[1] = t.y, e[2] = t.z, e[3] = t.w);
  else {
    if (be(e, t)) return;
    i.uniform4uiv(this.addr, t), Te(e, t);
  }
}
function m0(i, t, e) {
  const n = this.cache, r = e.allocateTextureUnit();
  n[0] !== r && (i.uniform1i(this.addr, r), n[0] = r);
  let s;
  this.type === i.SAMPLER_2D_SHADOW ? (Uc.compareFunction = vl, s = Uc) : s = Nl, e.setTexture2D(t || s, r);
}
function g0(i, t, e) {
  const n = this.cache, r = e.allocateTextureUnit();
  n[0] !== r && (i.uniform1i(this.addr, r), n[0] = r), e.setTexture3D(t || Ol, r);
}
function _0(i, t, e) {
  const n = this.cache, r = e.allocateTextureUnit();
  n[0] !== r && (i.uniform1i(this.addr, r), n[0] = r), e.setTextureCube(t || Bl, r);
}
function v0(i, t, e) {
  const n = this.cache, r = e.allocateTextureUnit();
  n[0] !== r && (i.uniform1i(this.addr, r), n[0] = r), e.setTexture2DArray(t || Fl, r);
}
function x0(i) {
  switch (i) {
    case 5126:
      return t0;
    // FLOAT
    case 35664:
      return e0;
    // _VEC2
    case 35665:
      return n0;
    // _VEC3
    case 35666:
      return i0;
    // _VEC4
    case 35674:
      return r0;
    // _MAT2
    case 35675:
      return s0;
    // _MAT3
    case 35676:
      return a0;
    // _MAT4
    case 5124:
    case 35670:
      return o0;
    // INT, BOOL
    case 35667:
    case 35671:
      return c0;
    // _VEC2
    case 35668:
    case 35672:
      return l0;
    // _VEC3
    case 35669:
    case 35673:
      return u0;
    // _VEC4
    case 5125:
      return h0;
    // UINT
    case 36294:
      return f0;
    // _VEC2
    case 36295:
      return d0;
    // _VEC3
    case 36296:
      return p0;
    // _VEC4
    case 35678:
    // SAMPLER_2D
    case 36198:
    // SAMPLER_EXTERNAL_OES
    case 36298:
    // INT_SAMPLER_2D
    case 36306:
    // UNSIGNED_INT_SAMPLER_2D
    case 35682:
      return m0;
    case 35679:
    // SAMPLER_3D
    case 36299:
    // INT_SAMPLER_3D
    case 36307:
      return g0;
    case 35680:
    // SAMPLER_CUBE
    case 36300:
    // INT_SAMPLER_CUBE
    case 36308:
    // UNSIGNED_INT_SAMPLER_CUBE
    case 36293:
      return _0;
    case 36289:
    // SAMPLER_2D_ARRAY
    case 36303:
    // INT_SAMPLER_2D_ARRAY
    case 36311:
    // UNSIGNED_INT_SAMPLER_2D_ARRAY
    case 36292:
      return v0;
  }
}
function M0(i, t) {
  i.uniform1fv(this.addr, t);
}
function y0(i, t) {
  const e = Mr(t, this.size, 2);
  i.uniform2fv(this.addr, e);
}
function S0(i, t) {
  const e = Mr(t, this.size, 3);
  i.uniform3fv(this.addr, e);
}
function E0(i, t) {
  const e = Mr(t, this.size, 4);
  i.uniform4fv(this.addr, e);
}
function b0(i, t) {
  const e = Mr(t, this.size, 4);
  i.uniformMatrix2fv(this.addr, !1, e);
}
function T0(i, t) {
  const e = Mr(t, this.size, 9);
  i.uniformMatrix3fv(this.addr, !1, e);
}
function A0(i, t) {
  const e = Mr(t, this.size, 16);
  i.uniformMatrix4fv(this.addr, !1, e);
}
function w0(i, t) {
  i.uniform1iv(this.addr, t);
}
function R0(i, t) {
  i.uniform2iv(this.addr, t);
}
function C0(i, t) {
  i.uniform3iv(this.addr, t);
}
function P0(i, t) {
  i.uniform4iv(this.addr, t);
}
function L0(i, t) {
  i.uniform1uiv(this.addr, t);
}
function D0(i, t) {
  i.uniform2uiv(this.addr, t);
}
function I0(i, t) {
  i.uniform3uiv(this.addr, t);
}
function U0(i, t) {
  i.uniform4uiv(this.addr, t);
}
function N0(i, t, e) {
  const n = this.cache, r = t.length, s = $s(e, r);
  be(n, s) || (i.uniform1iv(this.addr, s), Te(n, s));
  for (let a = 0; a !== r; ++a)
    e.setTexture2D(t[a] || Nl, s[a]);
}
function F0(i, t, e) {
  const n = this.cache, r = t.length, s = $s(e, r);
  be(n, s) || (i.uniform1iv(this.addr, s), Te(n, s));
  for (let a = 0; a !== r; ++a)
    e.setTexture3D(t[a] || Ol, s[a]);
}
function O0(i, t, e) {
  const n = this.cache, r = t.length, s = $s(e, r);
  be(n, s) || (i.uniform1iv(this.addr, s), Te(n, s));
  for (let a = 0; a !== r; ++a)
    e.setTextureCube(t[a] || Bl, s[a]);
}
function B0(i, t, e) {
  const n = this.cache, r = t.length, s = $s(e, r);
  be(n, s) || (i.uniform1iv(this.addr, s), Te(n, s));
  for (let a = 0; a !== r; ++a)
    e.setTexture2DArray(t[a] || Fl, s[a]);
}
function z0(i) {
  switch (i) {
    case 5126:
      return M0;
    // FLOAT
    case 35664:
      return y0;
    // _VEC2
    case 35665:
      return S0;
    // _VEC3
    case 35666:
      return E0;
    // _VEC4
    case 35674:
      return b0;
    // _MAT2
    case 35675:
      return T0;
    // _MAT3
    case 35676:
      return A0;
    // _MAT4
    case 5124:
    case 35670:
      return w0;
    // INT, BOOL
    case 35667:
    case 35671:
      return R0;
    // _VEC2
    case 35668:
    case 35672:
      return C0;
    // _VEC3
    case 35669:
    case 35673:
      return P0;
    // _VEC4
    case 5125:
      return L0;
    // UINT
    case 36294:
      return D0;
    // _VEC2
    case 36295:
      return I0;
    // _VEC3
    case 36296:
      return U0;
    // _VEC4
    case 35678:
    // SAMPLER_2D
    case 36198:
    // SAMPLER_EXTERNAL_OES
    case 36298:
    // INT_SAMPLER_2D
    case 36306:
    // UNSIGNED_INT_SAMPLER_2D
    case 35682:
      return N0;
    case 35679:
    // SAMPLER_3D
    case 36299:
    // INT_SAMPLER_3D
    case 36307:
      return F0;
    case 35680:
    // SAMPLER_CUBE
    case 36300:
    // INT_SAMPLER_CUBE
    case 36308:
    // UNSIGNED_INT_SAMPLER_CUBE
    case 36293:
      return O0;
    case 36289:
    // SAMPLER_2D_ARRAY
    case 36303:
    // INT_SAMPLER_2D_ARRAY
    case 36311:
    // UNSIGNED_INT_SAMPLER_2D_ARRAY
    case 36292:
      return B0;
  }
}
class k0 {
  constructor(t, e, n) {
    this.id = t, this.addr = n, this.cache = [], this.type = e.type, this.setValue = x0(e.type);
  }
}
class H0 {
  constructor(t, e, n) {
    this.id = t, this.addr = n, this.cache = [], this.type = e.type, this.size = e.size, this.setValue = z0(e.type);
  }
}
class G0 {
  constructor(t) {
    this.id = t, this.seq = [], this.map = {};
  }
  setValue(t, e, n) {
    const r = this.seq;
    for (let s = 0, a = r.length; s !== a; ++s) {
      const o = r[s];
      o.setValue(t, e[o.id], n);
    }
  }
}
const Ia = /(\w+)(\])?(\[|\.)?/g;
function kc(i, t) {
  i.seq.push(t), i.map[t.id] = t;
}
function V0(i, t, e) {
  const n = i.name, r = n.length;
  for (Ia.lastIndex = 0; ; ) {
    const s = Ia.exec(n), a = Ia.lastIndex;
    let o = s[1];
    const c = s[2] === "]", l = s[3];
    if (c && (o = o | 0), l === void 0 || l === "[" && a + 2 === r) {
      kc(e, l === void 0 ? new k0(o, i, t) : new H0(o, i, t));
      break;
    } else {
      let f = e.map[o];
      f === void 0 && (f = new G0(o), kc(e, f)), e = f;
    }
  }
}
class Us {
  constructor(t, e) {
    this.seq = [], this.map = {};
    const n = t.getProgramParameter(e, t.ACTIVE_UNIFORMS);
    for (let r = 0; r < n; ++r) {
      const s = t.getActiveUniform(e, r), a = t.getUniformLocation(e, s.name);
      V0(s, a, this);
    }
  }
  setValue(t, e, n, r) {
    const s = this.map[e];
    s !== void 0 && s.setValue(t, n, r);
  }
  setOptional(t, e, n) {
    const r = e[n];
    r !== void 0 && this.setValue(t, n, r);
  }
  static upload(t, e, n, r) {
    for (let s = 0, a = e.length; s !== a; ++s) {
      const o = e[s], c = n[o.id];
      c.needsUpdate !== !1 && o.setValue(t, c.value, r);
    }
  }
  static seqWithValue(t, e) {
    const n = [];
    for (let r = 0, s = t.length; r !== s; ++r) {
      const a = t[r];
      a.id in e && n.push(a);
    }
    return n;
  }
}
function Hc(i, t, e) {
  const n = i.createShader(t);
  return i.shaderSource(n, e), i.compileShader(n), n;
}
const W0 = 37297;
let X0 = 0;
function q0(i, t) {
  const e = i.split(`
`), n = [], r = Math.max(t - 6, 0), s = Math.min(t + 6, e.length);
  for (let a = r; a < s; a++) {
    const o = a + 1;
    n.push(`${o === t ? ">" : " "} ${o}: ${e[a]}`);
  }
  return n.join(`
`);
}
const Gc = /* @__PURE__ */ new Kt();
function Y0(i) {
  se._getMatrix(Gc, se.workingColorSpace, i);
  const t = `mat3( ${Gc.elements.map((e) => e.toFixed(4))} )`;
  switch (se.getTransfer(i)) {
    case zs:
      return [t, "LinearTransferOETF"];
    case le:
      return [t, "sRGBTransferOETF"];
    default:
      return console.warn("THREE.WebGLProgram: Unsupported color space: ", i), [t, "LinearTransferOETF"];
  }
}
function Vc(i, t, e) {
  const n = i.getShaderParameter(t, i.COMPILE_STATUS), s = (i.getShaderInfoLog(t) || "").trim();
  if (n && s === "") return "";
  const a = /ERROR: 0:(\d+)/.exec(s);
  if (a) {
    const o = parseInt(a[1]);
    return e.toUpperCase() + `

` + s + `

` + q0(i.getShaderSource(t), o);
  } else
    return s;
}
function $0(i, t) {
  const e = Y0(t);
  return [
    `vec4 ${i}( vec4 value ) {`,
    `	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,
    "}"
  ].join(`
`);
}
function K0(i, t) {
  let e;
  switch (t) {
    case Fu:
      e = "Linear";
      break;
    case Ou:
      e = "Reinhard";
      break;
    case Bu:
      e = "Cineon";
      break;
    case zu:
      e = "ACESFilmic";
      break;
    case Hu:
      e = "AgX";
      break;
    case Gu:
      e = "Neutral";
      break;
    case ku:
      e = "Custom";
      break;
    default:
      console.warn("THREE.WebGLProgram: Unsupported toneMapping:", t), e = "Linear";
  }
  return "vec3 " + i + "( vec3 color ) { return " + e + "ToneMapping( color ); }";
}
const Rs = /* @__PURE__ */ new W();
function Z0() {
  se.getLuminanceCoefficients(Rs);
  const i = Rs.x.toFixed(4), t = Rs.y.toFixed(4), e = Rs.z.toFixed(4);
  return [
    "float luminance( const in vec3 rgb ) {",
    `	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,
    "	return dot( weights, rgb );",
    "}"
  ].join(`
`);
}
function J0(i) {
  return [
    i.extensionClipCullDistance ? "#extension GL_ANGLE_clip_cull_distance : require" : "",
    i.extensionMultiDraw ? "#extension GL_ANGLE_multi_draw : require" : ""
  ].filter(Nr).join(`
`);
}
function Q0(i) {
  const t = [];
  for (const e in i) {
    const n = i[e];
    n !== !1 && t.push("#define " + e + " " + n);
  }
  return t.join(`
`);
}
function j0(i, t) {
  const e = {}, n = i.getProgramParameter(t, i.ACTIVE_ATTRIBUTES);
  for (let r = 0; r < n; r++) {
    const s = i.getActiveAttrib(t, r), a = s.name;
    let o = 1;
    s.type === i.FLOAT_MAT2 && (o = 2), s.type === i.FLOAT_MAT3 && (o = 3), s.type === i.FLOAT_MAT4 && (o = 4), e[a] = {
      type: s.type,
      location: i.getAttribLocation(t, a),
      locationSize: o
    };
  }
  return e;
}
function Nr(i) {
  return i !== "";
}
function Wc(i, t) {
  const e = t.numSpotLightShadows + t.numSpotLightMaps - t.numSpotLightShadowsWithMaps;
  return i.replace(/NUM_DIR_LIGHTS/g, t.numDirLights).replace(/NUM_SPOT_LIGHTS/g, t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g, t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g, e).replace(/NUM_RECT_AREA_LIGHTS/g, t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g, t.numPointLights).replace(/NUM_HEMI_LIGHTS/g, t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g, t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g, t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g, t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g, t.numPointLightShadows);
}
function Xc(i, t) {
  return i.replace(/NUM_CLIPPING_PLANES/g, t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g, t.numClippingPlanes - t.numClipIntersection);
}
const tm = /^[ \t]*#include +<([\w\d./]+)>/gm;
function Ao(i) {
  return i.replace(tm, nm);
}
const em = /* @__PURE__ */ new Map();
function nm(i, t) {
  let e = Zt[t];
  if (e === void 0) {
    const n = em.get(t);
    if (n !== void 0)
      e = Zt[n], console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.', t, n);
    else
      throw new Error("Can not resolve #include <" + t + ">");
  }
  return Ao(e);
}
const im = /#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;
function qc(i) {
  return i.replace(im, rm);
}
function rm(i, t, e, n) {
  let r = "";
  for (let s = parseInt(t); s < parseInt(e); s++)
    r += n.replace(/\[\s*i\s*\]/g, "[ " + s + " ]").replace(/UNROLLED_LOOP_INDEX/g, s);
  return r;
}
function Yc(i) {
  let t = `precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;
  return i.precision === "highp" ? t += `
#define HIGH_PRECISION` : i.precision === "mediump" ? t += `
#define MEDIUM_PRECISION` : i.precision === "lowp" && (t += `
#define LOW_PRECISION`), t;
}
function sm(i) {
  let t = "SHADOWMAP_TYPE_BASIC";
  return i.shadowMapType === cl ? t = "SHADOWMAP_TYPE_PCF" : i.shadowMapType === mu ? t = "SHADOWMAP_TYPE_PCF_SOFT" : i.shadowMapType === On && (t = "SHADOWMAP_TYPE_VSM"), t;
}
function am(i) {
  let t = "ENVMAP_TYPE_CUBE";
  if (i.envMap)
    switch (i.envMapMode) {
      case ur:
      case hr:
        t = "ENVMAP_TYPE_CUBE";
        break;
      case Ws:
        t = "ENVMAP_TYPE_CUBE_UV";
        break;
    }
  return t;
}
function om(i) {
  let t = "ENVMAP_MODE_REFLECTION";
  return i.envMap && i.envMapMode === hr && (t = "ENVMAP_MODE_REFRACTION"), t;
}
function cm(i) {
  let t = "ENVMAP_BLENDING_NONE";
  if (i.envMap)
    switch (i.combine) {
      case ll:
        t = "ENVMAP_BLENDING_MULTIPLY";
        break;
      case Uu:
        t = "ENVMAP_BLENDING_MIX";
        break;
      case Nu:
        t = "ENVMAP_BLENDING_ADD";
        break;
    }
  return t;
}
function lm(i) {
  const t = i.envMapCubeUVHeight;
  if (t === null) return null;
  const e = Math.log2(t) - 2, n = 1 / t;
  return { texelWidth: 1 / (3 * Math.max(Math.pow(2, e), 112)), texelHeight: n, maxMip: e };
}
function um(i, t, e, n) {
  const r = i.getContext(), s = e.defines;
  let a = e.vertexShader, o = e.fragmentShader;
  const c = sm(e), l = am(e), u = om(e), f = cm(e), d = lm(e), p = J0(e), _ = Q0(s), y = r.createProgram();
  let g, m, b = e.glslVersion ? "#version " + e.glslVersion + `
` : "";
  e.isRawShaderMaterial ? (g = [
    "#define SHADER_TYPE " + e.shaderType,
    "#define SHADER_NAME " + e.shaderName,
    _
  ].filter(Nr).join(`
`), g.length > 0 && (g += `
`), m = [
    "#define SHADER_TYPE " + e.shaderType,
    "#define SHADER_NAME " + e.shaderName,
    _
  ].filter(Nr).join(`
`), m.length > 0 && (m += `
`)) : (g = [
    Yc(e),
    "#define SHADER_TYPE " + e.shaderType,
    "#define SHADER_NAME " + e.shaderName,
    _,
    e.extensionClipCullDistance ? "#define USE_CLIP_DISTANCE" : "",
    e.batching ? "#define USE_BATCHING" : "",
    e.batchingColor ? "#define USE_BATCHING_COLOR" : "",
    e.instancing ? "#define USE_INSTANCING" : "",
    e.instancingColor ? "#define USE_INSTANCING_COLOR" : "",
    e.instancingMorph ? "#define USE_INSTANCING_MORPH" : "",
    e.useFog && e.fog ? "#define USE_FOG" : "",
    e.useFog && e.fogExp2 ? "#define FOG_EXP2" : "",
    e.map ? "#define USE_MAP" : "",
    e.envMap ? "#define USE_ENVMAP" : "",
    e.envMap ? "#define " + u : "",
    e.lightMap ? "#define USE_LIGHTMAP" : "",
    e.aoMap ? "#define USE_AOMAP" : "",
    e.bumpMap ? "#define USE_BUMPMAP" : "",
    e.normalMap ? "#define USE_NORMALMAP" : "",
    e.normalMapObjectSpace ? "#define USE_NORMALMAP_OBJECTSPACE" : "",
    e.normalMapTangentSpace ? "#define USE_NORMALMAP_TANGENTSPACE" : "",
    e.displacementMap ? "#define USE_DISPLACEMENTMAP" : "",
    e.emissiveMap ? "#define USE_EMISSIVEMAP" : "",
    e.anisotropy ? "#define USE_ANISOTROPY" : "",
    e.anisotropyMap ? "#define USE_ANISOTROPYMAP" : "",
    e.clearcoatMap ? "#define USE_CLEARCOATMAP" : "",
    e.clearcoatRoughnessMap ? "#define USE_CLEARCOAT_ROUGHNESSMAP" : "",
    e.clearcoatNormalMap ? "#define USE_CLEARCOAT_NORMALMAP" : "",
    e.iridescenceMap ? "#define USE_IRIDESCENCEMAP" : "",
    e.iridescenceThicknessMap ? "#define USE_IRIDESCENCE_THICKNESSMAP" : "",
    e.specularMap ? "#define USE_SPECULARMAP" : "",
    e.specularColorMap ? "#define USE_SPECULAR_COLORMAP" : "",
    e.specularIntensityMap ? "#define USE_SPECULAR_INTENSITYMAP" : "",
    e.roughnessMap ? "#define USE_ROUGHNESSMAP" : "",
    e.metalnessMap ? "#define USE_METALNESSMAP" : "",
    e.alphaMap ? "#define USE_ALPHAMAP" : "",
    e.alphaHash ? "#define USE_ALPHAHASH" : "",
    e.transmission ? "#define USE_TRANSMISSION" : "",
    e.transmissionMap ? "#define USE_TRANSMISSIONMAP" : "",
    e.thicknessMap ? "#define USE_THICKNESSMAP" : "",
    e.sheenColorMap ? "#define USE_SHEEN_COLORMAP" : "",
    e.sheenRoughnessMap ? "#define USE_SHEEN_ROUGHNESSMAP" : "",
    //
    e.mapUv ? "#define MAP_UV " + e.mapUv : "",
    e.alphaMapUv ? "#define ALPHAMAP_UV " + e.alphaMapUv : "",
    e.lightMapUv ? "#define LIGHTMAP_UV " + e.lightMapUv : "",
    e.aoMapUv ? "#define AOMAP_UV " + e.aoMapUv : "",
    e.emissiveMapUv ? "#define EMISSIVEMAP_UV " + e.emissiveMapUv : "",
    e.bumpMapUv ? "#define BUMPMAP_UV " + e.bumpMapUv : "",
    e.normalMapUv ? "#define NORMALMAP_UV " + e.normalMapUv : "",
    e.displacementMapUv ? "#define DISPLACEMENTMAP_UV " + e.displacementMapUv : "",
    e.metalnessMapUv ? "#define METALNESSMAP_UV " + e.metalnessMapUv : "",
    e.roughnessMapUv ? "#define ROUGHNESSMAP_UV " + e.roughnessMapUv : "",
    e.anisotropyMapUv ? "#define ANISOTROPYMAP_UV " + e.anisotropyMapUv : "",
    e.clearcoatMapUv ? "#define CLEARCOATMAP_UV " + e.clearcoatMapUv : "",
    e.clearcoatNormalMapUv ? "#define CLEARCOAT_NORMALMAP_UV " + e.clearcoatNormalMapUv : "",
    e.clearcoatRoughnessMapUv ? "#define CLEARCOAT_ROUGHNESSMAP_UV " + e.clearcoatRoughnessMapUv : "",
    e.iridescenceMapUv ? "#define IRIDESCENCEMAP_UV " + e.iridescenceMapUv : "",
    e.iridescenceThicknessMapUv ? "#define IRIDESCENCE_THICKNESSMAP_UV " + e.iridescenceThicknessMapUv : "",
    e.sheenColorMapUv ? "#define SHEEN_COLORMAP_UV " + e.sheenColorMapUv : "",
    e.sheenRoughnessMapUv ? "#define SHEEN_ROUGHNESSMAP_UV " + e.sheenRoughnessMapUv : "",
    e.specularMapUv ? "#define SPECULARMAP_UV " + e.specularMapUv : "",
    e.specularColorMapUv ? "#define SPECULAR_COLORMAP_UV " + e.specularColorMapUv : "",
    e.specularIntensityMapUv ? "#define SPECULAR_INTENSITYMAP_UV " + e.specularIntensityMapUv : "",
    e.transmissionMapUv ? "#define TRANSMISSIONMAP_UV " + e.transmissionMapUv : "",
    e.thicknessMapUv ? "#define THICKNESSMAP_UV " + e.thicknessMapUv : "",
    //
    e.vertexTangents && e.flatShading === !1 ? "#define USE_TANGENT" : "",
    e.vertexColors ? "#define USE_COLOR" : "",
    e.vertexAlphas ? "#define USE_COLOR_ALPHA" : "",
    e.vertexUv1s ? "#define USE_UV1" : "",
    e.vertexUv2s ? "#define USE_UV2" : "",
    e.vertexUv3s ? "#define USE_UV3" : "",
    e.pointsUvs ? "#define USE_POINTS_UV" : "",
    e.flatShading ? "#define FLAT_SHADED" : "",
    e.skinning ? "#define USE_SKINNING" : "",
    e.morphTargets ? "#define USE_MORPHTARGETS" : "",
    e.morphNormals && e.flatShading === !1 ? "#define USE_MORPHNORMALS" : "",
    e.morphColors ? "#define USE_MORPHCOLORS" : "",
    e.morphTargetsCount > 0 ? "#define MORPHTARGETS_TEXTURE_STRIDE " + e.morphTextureStride : "",
    e.morphTargetsCount > 0 ? "#define MORPHTARGETS_COUNT " + e.morphTargetsCount : "",
    e.doubleSided ? "#define DOUBLE_SIDED" : "",
    e.flipSided ? "#define FLIP_SIDED" : "",
    e.shadowMapEnabled ? "#define USE_SHADOWMAP" : "",
    e.shadowMapEnabled ? "#define " + c : "",
    e.sizeAttenuation ? "#define USE_SIZEATTENUATION" : "",
    e.numLightProbes > 0 ? "#define USE_LIGHT_PROBES" : "",
    e.logarithmicDepthBuffer ? "#define USE_LOGARITHMIC_DEPTH_BUFFER" : "",
    e.reversedDepthBuffer ? "#define USE_REVERSED_DEPTH_BUFFER" : "",
    "uniform mat4 modelMatrix;",
    "uniform mat4 modelViewMatrix;",
    "uniform mat4 projectionMatrix;",
    "uniform mat4 viewMatrix;",
    "uniform mat3 normalMatrix;",
    "uniform vec3 cameraPosition;",
    "uniform bool isOrthographic;",
    "#ifdef USE_INSTANCING",
    "	attribute mat4 instanceMatrix;",
    "#endif",
    "#ifdef USE_INSTANCING_COLOR",
    "	attribute vec3 instanceColor;",
    "#endif",
    "#ifdef USE_INSTANCING_MORPH",
    "	uniform sampler2D morphTexture;",
    "#endif",
    "attribute vec3 position;",
    "attribute vec3 normal;",
    "attribute vec2 uv;",
    "#ifdef USE_UV1",
    "	attribute vec2 uv1;",
    "#endif",
    "#ifdef USE_UV2",
    "	attribute vec2 uv2;",
    "#endif",
    "#ifdef USE_UV3",
    "	attribute vec2 uv3;",
    "#endif",
    "#ifdef USE_TANGENT",
    "	attribute vec4 tangent;",
    "#endif",
    "#if defined( USE_COLOR_ALPHA )",
    "	attribute vec4 color;",
    "#elif defined( USE_COLOR )",
    "	attribute vec3 color;",
    "#endif",
    "#ifdef USE_SKINNING",
    "	attribute vec4 skinIndex;",
    "	attribute vec4 skinWeight;",
    "#endif",
    `
`
  ].filter(Nr).join(`
`), m = [
    Yc(e),
    "#define SHADER_TYPE " + e.shaderType,
    "#define SHADER_NAME " + e.shaderName,
    _,
    e.useFog && e.fog ? "#define USE_FOG" : "",
    e.useFog && e.fogExp2 ? "#define FOG_EXP2" : "",
    e.alphaToCoverage ? "#define ALPHA_TO_COVERAGE" : "",
    e.map ? "#define USE_MAP" : "",
    e.matcap ? "#define USE_MATCAP" : "",
    e.envMap ? "#define USE_ENVMAP" : "",
    e.envMap ? "#define " + l : "",
    e.envMap ? "#define " + u : "",
    e.envMap ? "#define " + f : "",
    d ? "#define CUBEUV_TEXEL_WIDTH " + d.texelWidth : "",
    d ? "#define CUBEUV_TEXEL_HEIGHT " + d.texelHeight : "",
    d ? "#define CUBEUV_MAX_MIP " + d.maxMip + ".0" : "",
    e.lightMap ? "#define USE_LIGHTMAP" : "",
    e.aoMap ? "#define USE_AOMAP" : "",
    e.bumpMap ? "#define USE_BUMPMAP" : "",
    e.normalMap ? "#define USE_NORMALMAP" : "",
    e.normalMapObjectSpace ? "#define USE_NORMALMAP_OBJECTSPACE" : "",
    e.normalMapTangentSpace ? "#define USE_NORMALMAP_TANGENTSPACE" : "",
    e.emissiveMap ? "#define USE_EMISSIVEMAP" : "",
    e.anisotropy ? "#define USE_ANISOTROPY" : "",
    e.anisotropyMap ? "#define USE_ANISOTROPYMAP" : "",
    e.clearcoat ? "#define USE_CLEARCOAT" : "",
    e.clearcoatMap ? "#define USE_CLEARCOATMAP" : "",
    e.clearcoatRoughnessMap ? "#define USE_CLEARCOAT_ROUGHNESSMAP" : "",
    e.clearcoatNormalMap ? "#define USE_CLEARCOAT_NORMALMAP" : "",
    e.dispersion ? "#define USE_DISPERSION" : "",
    e.iridescence ? "#define USE_IRIDESCENCE" : "",
    e.iridescenceMap ? "#define USE_IRIDESCENCEMAP" : "",
    e.iridescenceThicknessMap ? "#define USE_IRIDESCENCE_THICKNESSMAP" : "",
    e.specularMap ? "#define USE_SPECULARMAP" : "",
    e.specularColorMap ? "#define USE_SPECULAR_COLORMAP" : "",
    e.specularIntensityMap ? "#define USE_SPECULAR_INTENSITYMAP" : "",
    e.roughnessMap ? "#define USE_ROUGHNESSMAP" : "",
    e.metalnessMap ? "#define USE_METALNESSMAP" : "",
    e.alphaMap ? "#define USE_ALPHAMAP" : "",
    e.alphaTest ? "#define USE_ALPHATEST" : "",
    e.alphaHash ? "#define USE_ALPHAHASH" : "",
    e.sheen ? "#define USE_SHEEN" : "",
    e.sheenColorMap ? "#define USE_SHEEN_COLORMAP" : "",
    e.sheenRoughnessMap ? "#define USE_SHEEN_ROUGHNESSMAP" : "",
    e.transmission ? "#define USE_TRANSMISSION" : "",
    e.transmissionMap ? "#define USE_TRANSMISSIONMAP" : "",
    e.thicknessMap ? "#define USE_THICKNESSMAP" : "",
    e.vertexTangents && e.flatShading === !1 ? "#define USE_TANGENT" : "",
    e.vertexColors || e.instancingColor || e.batchingColor ? "#define USE_COLOR" : "",
    e.vertexAlphas ? "#define USE_COLOR_ALPHA" : "",
    e.vertexUv1s ? "#define USE_UV1" : "",
    e.vertexUv2s ? "#define USE_UV2" : "",
    e.vertexUv3s ? "#define USE_UV3" : "",
    e.pointsUvs ? "#define USE_POINTS_UV" : "",
    e.gradientMap ? "#define USE_GRADIENTMAP" : "",
    e.flatShading ? "#define FLAT_SHADED" : "",
    e.doubleSided ? "#define DOUBLE_SIDED" : "",
    e.flipSided ? "#define FLIP_SIDED" : "",
    e.shadowMapEnabled ? "#define USE_SHADOWMAP" : "",
    e.shadowMapEnabled ? "#define " + c : "",
    e.premultipliedAlpha ? "#define PREMULTIPLIED_ALPHA" : "",
    e.numLightProbes > 0 ? "#define USE_LIGHT_PROBES" : "",
    e.decodeVideoTexture ? "#define DECODE_VIDEO_TEXTURE" : "",
    e.decodeVideoTextureEmissive ? "#define DECODE_VIDEO_TEXTURE_EMISSIVE" : "",
    e.logarithmicDepthBuffer ? "#define USE_LOGARITHMIC_DEPTH_BUFFER" : "",
    e.reversedDepthBuffer ? "#define USE_REVERSED_DEPTH_BUFFER" : "",
    "uniform mat4 viewMatrix;",
    "uniform vec3 cameraPosition;",
    "uniform bool isOrthographic;",
    e.toneMapping !== oi ? "#define TONE_MAPPING" : "",
    e.toneMapping !== oi ? Zt.tonemapping_pars_fragment : "",
    // this code is required here because it is used by the toneMapping() function defined below
    e.toneMapping !== oi ? K0("toneMapping", e.toneMapping) : "",
    e.dithering ? "#define DITHERING" : "",
    e.opaque ? "#define OPAQUE" : "",
    Zt.colorspace_pars_fragment,
    // this code is required here because it is used by the various encoding/decoding function defined below
    $0("linearToOutputTexel", e.outputColorSpace),
    Z0(),
    e.useDepthPacking ? "#define DEPTH_PACKING " + e.depthPacking : "",
    `
`
  ].filter(Nr).join(`
`)), a = Ao(a), a = Wc(a, e), a = Xc(a, e), o = Ao(o), o = Wc(o, e), o = Xc(o, e), a = qc(a), o = qc(o), e.isRawShaderMaterial !== !0 && (b = `#version 300 es
`, g = [
    p,
    "#define attribute in",
    "#define varying out",
    "#define texture2D texture"
  ].join(`
`) + `
` + g, m = [
    "#define varying in",
    e.glslVersion === rc ? "" : "layout(location = 0) out highp vec4 pc_fragColor;",
    e.glslVersion === rc ? "" : "#define gl_FragColor pc_fragColor",
    "#define gl_FragDepthEXT gl_FragDepth",
    "#define texture2D texture",
    "#define textureCube texture",
    "#define texture2DProj textureProj",
    "#define texture2DLodEXT textureLod",
    "#define texture2DProjLodEXT textureProjLod",
    "#define textureCubeLodEXT textureLod",
    "#define texture2DGradEXT textureGrad",
    "#define texture2DProjGradEXT textureProjGrad",
    "#define textureCubeGradEXT textureGrad"
  ].join(`
`) + `
` + m);
  const T = b + g + a, E = b + m + o, h = Hc(r, r.VERTEX_SHADER, T), v = Hc(r, r.FRAGMENT_SHADER, E);
  r.attachShader(y, h), r.attachShader(y, v), e.index0AttributeName !== void 0 ? r.bindAttribLocation(y, 0, e.index0AttributeName) : e.morphTargets === !0 && r.bindAttribLocation(y, 0, "position"), r.linkProgram(y);
  function x(R) {
    if (i.debug.checkShaderErrors) {
      const P = r.getProgramInfoLog(y) || "", O = r.getShaderInfoLog(h) || "", D = r.getShaderInfoLog(v) || "", N = P.trim(), F = O.trim(), $ = D.trim();
      let U = !0, z = !0;
      if (r.getProgramParameter(y, r.LINK_STATUS) === !1)
        if (U = !1, typeof i.debug.onShaderError == "function")
          i.debug.onShaderError(r, y, h, v);
        else {
          const G = Vc(r, h, "vertex"), B = Vc(r, v, "fragment");
          console.error(
            "THREE.WebGLProgram: Shader Error " + r.getError() + " - VALIDATE_STATUS " + r.getProgramParameter(y, r.VALIDATE_STATUS) + `

Material Name: ` + R.name + `
Material Type: ` + R.type + `

Program Info Log: ` + N + `
` + G + `
` + B
          );
        }
      else N !== "" ? console.warn("THREE.WebGLProgram: Program Info Log:", N) : (F === "" || $ === "") && (z = !1);
      z && (R.diagnostics = {
        runnable: U,
        programLog: N,
        vertexShader: {
          log: F,
          prefix: g
        },
        fragmentShader: {
          log: $,
          prefix: m
        }
      });
    }
    r.deleteShader(h), r.deleteShader(v), A = new Us(r, y), M = j0(r, y);
  }
  let A;
  this.getUniforms = function() {
    return A === void 0 && x(this), A;
  };
  let M;
  this.getAttributes = function() {
    return M === void 0 && x(this), M;
  };
  let S = e.rendererExtensionParallelShaderCompile === !1;
  return this.isReady = function() {
    return S === !1 && (S = r.getProgramParameter(y, W0)), S;
  }, this.destroy = function() {
    n.releaseStatesOfProgram(this), r.deleteProgram(y), this.program = void 0;
  }, this.type = e.shaderType, this.name = e.shaderName, this.id = X0++, this.cacheKey = t, this.usedTimes = 1, this.program = y, this.vertexShader = h, this.fragmentShader = v, this;
}
let hm = 0;
class fm {
  constructor() {
    this.shaderCache = /* @__PURE__ */ new Map(), this.materialCache = /* @__PURE__ */ new Map();
  }
  update(t) {
    const e = t.vertexShader, n = t.fragmentShader, r = this._getShaderStage(e), s = this._getShaderStage(n), a = this._getShaderCacheForMaterial(t);
    return a.has(r) === !1 && (a.add(r), r.usedTimes++), a.has(s) === !1 && (a.add(s), s.usedTimes++), this;
  }
  remove(t) {
    const e = this.materialCache.get(t);
    for (const n of e)
      n.usedTimes--, n.usedTimes === 0 && this.shaderCache.delete(n.code);
    return this.materialCache.delete(t), this;
  }
  getVertexShaderID(t) {
    return this._getShaderStage(t.vertexShader).id;
  }
  getFragmentShaderID(t) {
    return this._getShaderStage(t.fragmentShader).id;
  }
  dispose() {
    this.shaderCache.clear(), this.materialCache.clear();
  }
  _getShaderCacheForMaterial(t) {
    const e = this.materialCache;
    let n = e.get(t);
    return n === void 0 && (n = /* @__PURE__ */ new Set(), e.set(t, n)), n;
  }
  _getShaderStage(t) {
    const e = this.shaderCache;
    let n = e.get(t);
    return n === void 0 && (n = new dm(t), e.set(t, n)), n;
  }
}
class dm {
  constructor(t) {
    this.id = hm++, this.code = t, this.usedTimes = 0;
  }
}
function pm(i, t, e, n, r, s, a) {
  const o = new yl(), c = new fm(), l = /* @__PURE__ */ new Set(), u = [], f = r.logarithmicDepthBuffer, d = r.vertexTextures;
  let p = r.precision;
  const _ = {
    MeshDepthMaterial: "depth",
    MeshDistanceMaterial: "distanceRGBA",
    MeshNormalMaterial: "normal",
    MeshBasicMaterial: "basic",
    MeshLambertMaterial: "lambert",
    MeshPhongMaterial: "phong",
    MeshToonMaterial: "toon",
    MeshStandardMaterial: "physical",
    MeshPhysicalMaterial: "physical",
    MeshMatcapMaterial: "matcap",
    LineBasicMaterial: "basic",
    LineDashedMaterial: "dashed",
    PointsMaterial: "points",
    ShadowMaterial: "shadow",
    SpriteMaterial: "sprite"
  };
  function y(M) {
    return l.add(M), M === 0 ? "uv" : `uv${M}`;
  }
  function g(M, S, R, P, O) {
    const D = P.fog, N = O.geometry, F = M.isMeshStandardMaterial ? P.environment : null, $ = (M.isMeshStandardMaterial ? e : t).get(M.envMap || F), U = $ && $.mapping === Ws ? $.image.height : null, z = _[M.type];
    M.precision !== null && (p = r.getMaxPrecision(M.precision), p !== M.precision && console.warn("THREE.WebGLProgram.getParameters:", M.precision, "not supported, using", p, "instead."));
    const G = N.morphAttributes.position || N.morphAttributes.normal || N.morphAttributes.color, B = G !== void 0 ? G.length : 0;
    let X = 0;
    N.morphAttributes.position !== void 0 && (X = 1), N.morphAttributes.normal !== void 0 && (X = 2), N.morphAttributes.color !== void 0 && (X = 3);
    let q, xt, Et, J;
    if (z) {
      const $t = yn[z];
      q = $t.vertexShader, xt = $t.fragmentShader;
    } else
      q = M.vertexShader, xt = M.fragmentShader, c.update(M), Et = c.getVertexShaderID(M), J = c.getFragmentShaderID(M);
    const et = i.getRenderTarget(), gt = i.state.buffers.depth.getReversed(), Nt = O.isInstancedMesh === !0, it = O.isBatchedMesh === !0, _t = !!M.map, vt = !!M.matcap, L = !!$, It = !!M.aoMap, lt = !!M.lightMap, ft = !!M.bumpMap, ot = !!M.normalMap, zt = !!M.displacementMap, St = !!M.emissiveMap, Ht = !!M.metalnessMap, ne = !!M.roughnessMap, ie = M.anisotropy > 0, I = M.clearcoat > 0, w = M.dispersion > 0, Y = M.iridescence > 0, tt = M.sheen > 0, ut = M.transmission > 0, nt = ie && !!M.anisotropyMap, at = I && !!M.clearcoatMap, j = I && !!M.clearcoatNormalMap, yt = I && !!M.clearcoatRoughnessMap, ct = Y && !!M.iridescenceMap, ht = Y && !!M.iridescenceThicknessMap, wt = tt && !!M.sheenColorMap, At = tt && !!M.sheenRoughnessMap, Lt = !!M.specularMap, Mt = !!M.specularColorMap, Yt = !!M.specularIntensityMap, k = ut && !!M.transmissionMap, mt = ut && !!M.thicknessMap, bt = !!M.gradientMap, Tt = !!M.alphaMap, rt = M.alphaTest > 0, st = !!M.alphaHash, Dt = !!M.extensions;
    let Ft = oi;
    M.toneMapped && (et === null || et.isXRRenderTarget === !0) && (Ft = i.toneMapping);
    const Jt = {
      shaderID: z,
      shaderType: M.type,
      shaderName: M.name,
      vertexShader: q,
      fragmentShader: xt,
      defines: M.defines,
      customVertexShaderID: Et,
      customFragmentShaderID: J,
      isRawShaderMaterial: M.isRawShaderMaterial === !0,
      glslVersion: M.glslVersion,
      precision: p,
      batching: it,
      batchingColor: it && O._colorsTexture !== null,
      instancing: Nt,
      instancingColor: Nt && O.instanceColor !== null,
      instancingMorph: Nt && O.morphTexture !== null,
      supportsVertexTextures: d,
      outputColorSpace: et === null ? i.outputColorSpace : et.isXRRenderTarget === !0 ? et.texture.colorSpace : fr,
      alphaToCoverage: !!M.alphaToCoverage,
      map: _t,
      matcap: vt,
      envMap: L,
      envMapMode: L && $.mapping,
      envMapCubeUVHeight: U,
      aoMap: It,
      lightMap: lt,
      bumpMap: ft,
      normalMap: ot,
      displacementMap: d && zt,
      emissiveMap: St,
      normalMapObjectSpace: ot && M.normalMapType === Yu,
      normalMapTangentSpace: ot && M.normalMapType === qu,
      metalnessMap: Ht,
      roughnessMap: ne,
      anisotropy: ie,
      anisotropyMap: nt,
      clearcoat: I,
      clearcoatMap: at,
      clearcoatNormalMap: j,
      clearcoatRoughnessMap: yt,
      dispersion: w,
      iridescence: Y,
      iridescenceMap: ct,
      iridescenceThicknessMap: ht,
      sheen: tt,
      sheenColorMap: wt,
      sheenRoughnessMap: At,
      specularMap: Lt,
      specularColorMap: Mt,
      specularIntensityMap: Yt,
      transmission: ut,
      transmissionMap: k,
      thicknessMap: mt,
      gradientMap: bt,
      opaque: M.transparent === !1 && M.blending === or && M.alphaToCoverage === !1,
      alphaMap: Tt,
      alphaTest: rt,
      alphaHash: st,
      combine: M.combine,
      //
      mapUv: _t && y(M.map.channel),
      aoMapUv: It && y(M.aoMap.channel),
      lightMapUv: lt && y(M.lightMap.channel),
      bumpMapUv: ft && y(M.bumpMap.channel),
      normalMapUv: ot && y(M.normalMap.channel),
      displacementMapUv: zt && y(M.displacementMap.channel),
      emissiveMapUv: St && y(M.emissiveMap.channel),
      metalnessMapUv: Ht && y(M.metalnessMap.channel),
      roughnessMapUv: ne && y(M.roughnessMap.channel),
      anisotropyMapUv: nt && y(M.anisotropyMap.channel),
      clearcoatMapUv: at && y(M.clearcoatMap.channel),
      clearcoatNormalMapUv: j && y(M.clearcoatNormalMap.channel),
      clearcoatRoughnessMapUv: yt && y(M.clearcoatRoughnessMap.channel),
      iridescenceMapUv: ct && y(M.iridescenceMap.channel),
      iridescenceThicknessMapUv: ht && y(M.iridescenceThicknessMap.channel),
      sheenColorMapUv: wt && y(M.sheenColorMap.channel),
      sheenRoughnessMapUv: At && y(M.sheenRoughnessMap.channel),
      specularMapUv: Lt && y(M.specularMap.channel),
      specularColorMapUv: Mt && y(M.specularColorMap.channel),
      specularIntensityMapUv: Yt && y(M.specularIntensityMap.channel),
      transmissionMapUv: k && y(M.transmissionMap.channel),
      thicknessMapUv: mt && y(M.thicknessMap.channel),
      alphaMapUv: Tt && y(M.alphaMap.channel),
      //
      vertexTangents: !!N.attributes.tangent && (ot || ie),
      vertexColors: M.vertexColors,
      vertexAlphas: M.vertexColors === !0 && !!N.attributes.color && N.attributes.color.itemSize === 4,
      pointsUvs: O.isPoints === !0 && !!N.attributes.uv && (_t || Tt),
      fog: !!D,
      useFog: M.fog === !0,
      fogExp2: !!D && D.isFogExp2,
      flatShading: M.flatShading === !0 && M.wireframe === !1,
      sizeAttenuation: M.sizeAttenuation === !0,
      logarithmicDepthBuffer: f,
      reversedDepthBuffer: gt,
      skinning: O.isSkinnedMesh === !0,
      morphTargets: N.morphAttributes.position !== void 0,
      morphNormals: N.morphAttributes.normal !== void 0,
      morphColors: N.morphAttributes.color !== void 0,
      morphTargetsCount: B,
      morphTextureStride: X,
      numDirLights: S.directional.length,
      numPointLights: S.point.length,
      numSpotLights: S.spot.length,
      numSpotLightMaps: S.spotLightMap.length,
      numRectAreaLights: S.rectArea.length,
      numHemiLights: S.hemi.length,
      numDirLightShadows: S.directionalShadowMap.length,
      numPointLightShadows: S.pointShadowMap.length,
      numSpotLightShadows: S.spotShadowMap.length,
      numSpotLightShadowsWithMaps: S.numSpotLightShadowsWithMaps,
      numLightProbes: S.numLightProbes,
      numClippingPlanes: a.numPlanes,
      numClipIntersection: a.numIntersection,
      dithering: M.dithering,
      shadowMapEnabled: i.shadowMap.enabled && R.length > 0,
      shadowMapType: i.shadowMap.type,
      toneMapping: Ft,
      decodeVideoTexture: _t && M.map.isVideoTexture === !0 && se.getTransfer(M.map.colorSpace) === le,
      decodeVideoTextureEmissive: St && M.emissiveMap.isVideoTexture === !0 && se.getTransfer(M.emissiveMap.colorSpace) === le,
      premultipliedAlpha: M.premultipliedAlpha,
      doubleSided: M.side === zn,
      flipSided: M.side === Ve,
      useDepthPacking: M.depthPacking >= 0,
      depthPacking: M.depthPacking || 0,
      index0AttributeName: M.index0AttributeName,
      extensionClipCullDistance: Dt && M.extensions.clipCullDistance === !0 && n.has("WEBGL_clip_cull_distance"),
      extensionMultiDraw: (Dt && M.extensions.multiDraw === !0 || it) && n.has("WEBGL_multi_draw"),
      rendererExtensionParallelShaderCompile: n.has("KHR_parallel_shader_compile"),
      customProgramCacheKey: M.customProgramCacheKey()
    };
    return Jt.vertexUv1s = l.has(1), Jt.vertexUv2s = l.has(2), Jt.vertexUv3s = l.has(3), l.clear(), Jt;
  }
  function m(M) {
    const S = [];
    if (M.shaderID ? S.push(M.shaderID) : (S.push(M.customVertexShaderID), S.push(M.customFragmentShaderID)), M.defines !== void 0)
      for (const R in M.defines)
        S.push(R), S.push(M.defines[R]);
    return M.isRawShaderMaterial === !1 && (b(S, M), T(S, M), S.push(i.outputColorSpace)), S.push(M.customProgramCacheKey), S.join();
  }
  function b(M, S) {
    M.push(S.precision), M.push(S.outputColorSpace), M.push(S.envMapMode), M.push(S.envMapCubeUVHeight), M.push(S.mapUv), M.push(S.alphaMapUv), M.push(S.lightMapUv), M.push(S.aoMapUv), M.push(S.bumpMapUv), M.push(S.normalMapUv), M.push(S.displacementMapUv), M.push(S.emissiveMapUv), M.push(S.metalnessMapUv), M.push(S.roughnessMapUv), M.push(S.anisotropyMapUv), M.push(S.clearcoatMapUv), M.push(S.clearcoatNormalMapUv), M.push(S.clearcoatRoughnessMapUv), M.push(S.iridescenceMapUv), M.push(S.iridescenceThicknessMapUv), M.push(S.sheenColorMapUv), M.push(S.sheenRoughnessMapUv), M.push(S.specularMapUv), M.push(S.specularColorMapUv), M.push(S.specularIntensityMapUv), M.push(S.transmissionMapUv), M.push(S.thicknessMapUv), M.push(S.combine), M.push(S.fogExp2), M.push(S.sizeAttenuation), M.push(S.morphTargetsCount), M.push(S.morphAttributeCount), M.push(S.numDirLights), M.push(S.numPointLights), M.push(S.numSpotLights), M.push(S.numSpotLightMaps), M.push(S.numHemiLights), M.push(S.numRectAreaLights), M.push(S.numDirLightShadows), M.push(S.numPointLightShadows), M.push(S.numSpotLightShadows), M.push(S.numSpotLightShadowsWithMaps), M.push(S.numLightProbes), M.push(S.shadowMapType), M.push(S.toneMapping), M.push(S.numClippingPlanes), M.push(S.numClipIntersection), M.push(S.depthPacking);
  }
  function T(M, S) {
    o.disableAll(), S.supportsVertexTextures && o.enable(0), S.instancing && o.enable(1), S.instancingColor && o.enable(2), S.instancingMorph && o.enable(3), S.matcap && o.enable(4), S.envMap && o.enable(5), S.normalMapObjectSpace && o.enable(6), S.normalMapTangentSpace && o.enable(7), S.clearcoat && o.enable(8), S.iridescence && o.enable(9), S.alphaTest && o.enable(10), S.vertexColors && o.enable(11), S.vertexAlphas && o.enable(12), S.vertexUv1s && o.enable(13), S.vertexUv2s && o.enable(14), S.vertexUv3s && o.enable(15), S.vertexTangents && o.enable(16), S.anisotropy && o.enable(17), S.alphaHash && o.enable(18), S.batching && o.enable(19), S.dispersion && o.enable(20), S.batchingColor && o.enable(21), S.gradientMap && o.enable(22), M.push(o.mask), o.disableAll(), S.fog && o.enable(0), S.useFog && o.enable(1), S.flatShading && o.enable(2), S.logarithmicDepthBuffer && o.enable(3), S.reversedDepthBuffer && o.enable(4), S.skinning && o.enable(5), S.morphTargets && o.enable(6), S.morphNormals && o.enable(7), S.morphColors && o.enable(8), S.premultipliedAlpha && o.enable(9), S.shadowMapEnabled && o.enable(10), S.doubleSided && o.enable(11), S.flipSided && o.enable(12), S.useDepthPacking && o.enable(13), S.dithering && o.enable(14), S.transmission && o.enable(15), S.sheen && o.enable(16), S.opaque && o.enable(17), S.pointsUvs && o.enable(18), S.decodeVideoTexture && o.enable(19), S.decodeVideoTextureEmissive && o.enable(20), S.alphaToCoverage && o.enable(21), M.push(o.mask);
  }
  function E(M) {
    const S = _[M.type];
    let R;
    if (S) {
      const P = yn[S];
      R = Eh.clone(P.uniforms);
    } else
      R = M.uniforms;
    return R;
  }
  function h(M, S) {
    let R;
    for (let P = 0, O = u.length; P < O; P++) {
      const D = u[P];
      if (D.cacheKey === S) {
        R = D, ++R.usedTimes;
        break;
      }
    }
    return R === void 0 && (R = new um(i, S, M, s), u.push(R)), R;
  }
  function v(M) {
    if (--M.usedTimes === 0) {
      const S = u.indexOf(M);
      u[S] = u[u.length - 1], u.pop(), M.destroy();
    }
  }
  function x(M) {
    c.remove(M);
  }
  function A() {
    c.dispose();
  }
  return {
    getParameters: g,
    getProgramCacheKey: m,
    getUniforms: E,
    acquireProgram: h,
    releaseProgram: v,
    releaseShaderCache: x,
    // Exposed for resource monitoring & error feedback via renderer.info:
    programs: u,
    dispose: A
  };
}
function mm() {
  let i = /* @__PURE__ */ new WeakMap();
  function t(a) {
    return i.has(a);
  }
  function e(a) {
    let o = i.get(a);
    return o === void 0 && (o = {}, i.set(a, o)), o;
  }
  function n(a) {
    i.delete(a);
  }
  function r(a, o, c) {
    i.get(a)[o] = c;
  }
  function s() {
    i = /* @__PURE__ */ new WeakMap();
  }
  return {
    has: t,
    get: e,
    remove: n,
    update: r,
    dispose: s
  };
}
function gm(i, t) {
  return i.groupOrder !== t.groupOrder ? i.groupOrder - t.groupOrder : i.renderOrder !== t.renderOrder ? i.renderOrder - t.renderOrder : i.material.id !== t.material.id ? i.material.id - t.material.id : i.z !== t.z ? i.z - t.z : i.id - t.id;
}
function $c(i, t) {
  return i.groupOrder !== t.groupOrder ? i.groupOrder - t.groupOrder : i.renderOrder !== t.renderOrder ? i.renderOrder - t.renderOrder : i.z !== t.z ? t.z - i.z : i.id - t.id;
}
function Kc() {
  const i = [];
  let t = 0;
  const e = [], n = [], r = [];
  function s() {
    t = 0, e.length = 0, n.length = 0, r.length = 0;
  }
  function a(f, d, p, _, y, g) {
    let m = i[t];
    return m === void 0 ? (m = {
      id: f.id,
      object: f,
      geometry: d,
      material: p,
      groupOrder: _,
      renderOrder: f.renderOrder,
      z: y,
      group: g
    }, i[t] = m) : (m.id = f.id, m.object = f, m.geometry = d, m.material = p, m.groupOrder = _, m.renderOrder = f.renderOrder, m.z = y, m.group = g), t++, m;
  }
  function o(f, d, p, _, y, g) {
    const m = a(f, d, p, _, y, g);
    p.transmission > 0 ? n.push(m) : p.transparent === !0 ? r.push(m) : e.push(m);
  }
  function c(f, d, p, _, y, g) {
    const m = a(f, d, p, _, y, g);
    p.transmission > 0 ? n.unshift(m) : p.transparent === !0 ? r.unshift(m) : e.unshift(m);
  }
  function l(f, d) {
    e.length > 1 && e.sort(f || gm), n.length > 1 && n.sort(d || $c), r.length > 1 && r.sort(d || $c);
  }
  function u() {
    for (let f = t, d = i.length; f < d; f++) {
      const p = i[f];
      if (p.id === null) break;
      p.id = null, p.object = null, p.geometry = null, p.material = null, p.group = null;
    }
  }
  return {
    opaque: e,
    transmissive: n,
    transparent: r,
    init: s,
    push: o,
    unshift: c,
    finish: u,
    sort: l
  };
}
function _m() {
  let i = /* @__PURE__ */ new WeakMap();
  function t(n, r) {
    const s = i.get(n);
    let a;
    return s === void 0 ? (a = new Kc(), i.set(n, [a])) : r >= s.length ? (a = new Kc(), s.push(a)) : a = s[r], a;
  }
  function e() {
    i = /* @__PURE__ */ new WeakMap();
  }
  return {
    get: t,
    dispose: e
  };
}
function vm() {
  const i = {};
  return {
    get: function(t) {
      if (i[t.id] !== void 0)
        return i[t.id];
      let e;
      switch (t.type) {
        case "DirectionalLight":
          e = {
            direction: new W(),
            color: new ee()
          };
          break;
        case "SpotLight":
          e = {
            position: new W(),
            direction: new W(),
            color: new ee(),
            distance: 0,
            coneCos: 0,
            penumbraCos: 0,
            decay: 0
          };
          break;
        case "PointLight":
          e = {
            position: new W(),
            color: new ee(),
            distance: 0,
            decay: 0
          };
          break;
        case "HemisphereLight":
          e = {
            direction: new W(),
            skyColor: new ee(),
            groundColor: new ee()
          };
          break;
        case "RectAreaLight":
          e = {
            color: new ee(),
            position: new W(),
            halfWidth: new W(),
            halfHeight: new W()
          };
          break;
      }
      return i[t.id] = e, e;
    }
  };
}
function xm() {
  const i = {};
  return {
    get: function(t) {
      if (i[t.id] !== void 0)
        return i[t.id];
      let e;
      switch (t.type) {
        case "DirectionalLight":
          e = {
            shadowIntensity: 1,
            shadowBias: 0,
            shadowNormalBias: 0,
            shadowRadius: 1,
            shadowMapSize: new qt()
          };
          break;
        case "SpotLight":
          e = {
            shadowIntensity: 1,
            shadowBias: 0,
            shadowNormalBias: 0,
            shadowRadius: 1,
            shadowMapSize: new qt()
          };
          break;
        case "PointLight":
          e = {
            shadowIntensity: 1,
            shadowBias: 0,
            shadowNormalBias: 0,
            shadowRadius: 1,
            shadowMapSize: new qt(),
            shadowCameraNear: 1,
            shadowCameraFar: 1e3
          };
          break;
      }
      return i[t.id] = e, e;
    }
  };
}
let Mm = 0;
function ym(i, t) {
  return (t.castShadow ? 2 : 0) - (i.castShadow ? 2 : 0) + (t.map ? 1 : 0) - (i.map ? 1 : 0);
}
function Sm(i) {
  const t = new vm(), e = xm(), n = {
    version: 0,
    hash: {
      directionalLength: -1,
      pointLength: -1,
      spotLength: -1,
      rectAreaLength: -1,
      hemiLength: -1,
      numDirectionalShadows: -1,
      numPointShadows: -1,
      numSpotShadows: -1,
      numSpotMaps: -1,
      numLightProbes: -1
    },
    ambient: [0, 0, 0],
    probe: [],
    directional: [],
    directionalShadow: [],
    directionalShadowMap: [],
    directionalShadowMatrix: [],
    spot: [],
    spotLightMap: [],
    spotShadow: [],
    spotShadowMap: [],
    spotLightMatrix: [],
    rectArea: [],
    rectAreaLTC1: null,
    rectAreaLTC2: null,
    point: [],
    pointShadow: [],
    pointShadowMap: [],
    pointShadowMatrix: [],
    hemi: [],
    numSpotLightShadowsWithMaps: 0,
    numLightProbes: 0
  };
  for (let l = 0; l < 9; l++) n.probe.push(new W());
  const r = new W(), s = new ge(), a = new ge();
  function o(l) {
    let u = 0, f = 0, d = 0;
    for (let M = 0; M < 9; M++) n.probe[M].set(0, 0, 0);
    let p = 0, _ = 0, y = 0, g = 0, m = 0, b = 0, T = 0, E = 0, h = 0, v = 0, x = 0;
    l.sort(ym);
    for (let M = 0, S = l.length; M < S; M++) {
      const R = l[M], P = R.color, O = R.intensity, D = R.distance, N = R.shadow && R.shadow.map ? R.shadow.map.texture : null;
      if (R.isAmbientLight)
        u += P.r * O, f += P.g * O, d += P.b * O;
      else if (R.isLightProbe) {
        for (let F = 0; F < 9; F++)
          n.probe[F].addScaledVector(R.sh.coefficients[F], O);
        x++;
      } else if (R.isDirectionalLight) {
        const F = t.get(R);
        if (F.color.copy(R.color).multiplyScalar(R.intensity), R.castShadow) {
          const $ = R.shadow, U = e.get(R);
          U.shadowIntensity = $.intensity, U.shadowBias = $.bias, U.shadowNormalBias = $.normalBias, U.shadowRadius = $.radius, U.shadowMapSize = $.mapSize, n.directionalShadow[p] = U, n.directionalShadowMap[p] = N, n.directionalShadowMatrix[p] = R.shadow.matrix, b++;
        }
        n.directional[p] = F, p++;
      } else if (R.isSpotLight) {
        const F = t.get(R);
        F.position.setFromMatrixPosition(R.matrixWorld), F.color.copy(P).multiplyScalar(O), F.distance = D, F.coneCos = Math.cos(R.angle), F.penumbraCos = Math.cos(R.angle * (1 - R.penumbra)), F.decay = R.decay, n.spot[y] = F;
        const $ = R.shadow;
        if (R.map && (n.spotLightMap[h] = R.map, h++, $.updateMatrices(R), R.castShadow && v++), n.spotLightMatrix[y] = $.matrix, R.castShadow) {
          const U = e.get(R);
          U.shadowIntensity = $.intensity, U.shadowBias = $.bias, U.shadowNormalBias = $.normalBias, U.shadowRadius = $.radius, U.shadowMapSize = $.mapSize, n.spotShadow[y] = U, n.spotShadowMap[y] = N, E++;
        }
        y++;
      } else if (R.isRectAreaLight) {
        const F = t.get(R);
        F.color.copy(P).multiplyScalar(O), F.halfWidth.set(R.width * 0.5, 0, 0), F.halfHeight.set(0, R.height * 0.5, 0), n.rectArea[g] = F, g++;
      } else if (R.isPointLight) {
        const F = t.get(R);
        if (F.color.copy(R.color).multiplyScalar(R.intensity), F.distance = R.distance, F.decay = R.decay, R.castShadow) {
          const $ = R.shadow, U = e.get(R);
          U.shadowIntensity = $.intensity, U.shadowBias = $.bias, U.shadowNormalBias = $.normalBias, U.shadowRadius = $.radius, U.shadowMapSize = $.mapSize, U.shadowCameraNear = $.camera.near, U.shadowCameraFar = $.camera.far, n.pointShadow[_] = U, n.pointShadowMap[_] = N, n.pointShadowMatrix[_] = R.shadow.matrix, T++;
        }
        n.point[_] = F, _++;
      } else if (R.isHemisphereLight) {
        const F = t.get(R);
        F.skyColor.copy(R.color).multiplyScalar(O), F.groundColor.copy(R.groundColor).multiplyScalar(O), n.hemi[m] = F, m++;
      }
    }
    g > 0 && (i.has("OES_texture_float_linear") === !0 ? (n.rectAreaLTC1 = Ct.LTC_FLOAT_1, n.rectAreaLTC2 = Ct.LTC_FLOAT_2) : (n.rectAreaLTC1 = Ct.LTC_HALF_1, n.rectAreaLTC2 = Ct.LTC_HALF_2)), n.ambient[0] = u, n.ambient[1] = f, n.ambient[2] = d;
    const A = n.hash;
    (A.directionalLength !== p || A.pointLength !== _ || A.spotLength !== y || A.rectAreaLength !== g || A.hemiLength !== m || A.numDirectionalShadows !== b || A.numPointShadows !== T || A.numSpotShadows !== E || A.numSpotMaps !== h || A.numLightProbes !== x) && (n.directional.length = p, n.spot.length = y, n.rectArea.length = g, n.point.length = _, n.hemi.length = m, n.directionalShadow.length = b, n.directionalShadowMap.length = b, n.pointShadow.length = T, n.pointShadowMap.length = T, n.spotShadow.length = E, n.spotShadowMap.length = E, n.directionalShadowMatrix.length = b, n.pointShadowMatrix.length = T, n.spotLightMatrix.length = E + h - v, n.spotLightMap.length = h, n.numSpotLightShadowsWithMaps = v, n.numLightProbes = x, A.directionalLength = p, A.pointLength = _, A.spotLength = y, A.rectAreaLength = g, A.hemiLength = m, A.numDirectionalShadows = b, A.numPointShadows = T, A.numSpotShadows = E, A.numSpotMaps = h, A.numLightProbes = x, n.version = Mm++);
  }
  function c(l, u) {
    let f = 0, d = 0, p = 0, _ = 0, y = 0;
    const g = u.matrixWorldInverse;
    for (let m = 0, b = l.length; m < b; m++) {
      const T = l[m];
      if (T.isDirectionalLight) {
        const E = n.directional[f];
        E.direction.setFromMatrixPosition(T.matrixWorld), r.setFromMatrixPosition(T.target.matrixWorld), E.direction.sub(r), E.direction.transformDirection(g), f++;
      } else if (T.isSpotLight) {
        const E = n.spot[p];
        E.position.setFromMatrixPosition(T.matrixWorld), E.position.applyMatrix4(g), E.direction.setFromMatrixPosition(T.matrixWorld), r.setFromMatrixPosition(T.target.matrixWorld), E.direction.sub(r), E.direction.transformDirection(g), p++;
      } else if (T.isRectAreaLight) {
        const E = n.rectArea[_];
        E.position.setFromMatrixPosition(T.matrixWorld), E.position.applyMatrix4(g), a.identity(), s.copy(T.matrixWorld), s.premultiply(g), a.extractRotation(s), E.halfWidth.set(T.width * 0.5, 0, 0), E.halfHeight.set(0, T.height * 0.5, 0), E.halfWidth.applyMatrix4(a), E.halfHeight.applyMatrix4(a), _++;
      } else if (T.isPointLight) {
        const E = n.point[d];
        E.position.setFromMatrixPosition(T.matrixWorld), E.position.applyMatrix4(g), d++;
      } else if (T.isHemisphereLight) {
        const E = n.hemi[y];
        E.direction.setFromMatrixPosition(T.matrixWorld), E.direction.transformDirection(g), y++;
      }
    }
  }
  return {
    setup: o,
    setupView: c,
    state: n
  };
}
function Zc(i) {
  const t = new Sm(i), e = [], n = [];
  function r(u) {
    l.camera = u, e.length = 0, n.length = 0;
  }
  function s(u) {
    e.push(u);
  }
  function a(u) {
    n.push(u);
  }
  function o() {
    t.setup(e);
  }
  function c(u) {
    t.setupView(e, u);
  }
  const l = {
    lightsArray: e,
    shadowsArray: n,
    camera: null,
    lights: t,
    transmissionRenderTarget: {}
  };
  return {
    init: r,
    state: l,
    setupLights: o,
    setupLightsView: c,
    pushLight: s,
    pushShadow: a
  };
}
function Em(i) {
  let t = /* @__PURE__ */ new WeakMap();
  function e(r, s = 0) {
    const a = t.get(r);
    let o;
    return a === void 0 ? (o = new Zc(i), t.set(r, [o])) : s >= a.length ? (o = new Zc(i), a.push(o)) : o = a[s], o;
  }
  function n() {
    t = /* @__PURE__ */ new WeakMap();
  }
  return {
    get: e,
    dispose: n
  };
}
const bm = `void main() {
	gl_Position = vec4( position, 1.0 );
}`, Tm = `uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;
function Am(i, t, e) {
  let n = new Rl();
  const r = new qt(), s = new qt(), a = new xe(), o = new Jh({ depthPacking: Xu }), c = new Qh(), l = {}, u = e.maxTextureSize, f = { [ci]: Ve, [Ve]: ci, [zn]: zn }, d = new sn({
    defines: {
      VSM_SAMPLES: 8
    },
    uniforms: {
      shadow_pass: { value: null },
      resolution: { value: new qt() },
      radius: { value: 4 }
    },
    vertexShader: bm,
    fragmentShader: Tm
  }), p = d.clone();
  p.defines.HORIZONTAL_PASS = 1;
  const _ = new an();
  _.setAttribute(
    "position",
    new rn(
      new Float32Array([-1, -1, 0.5, 3, -1, 0.5, -1, 3, 0.5]),
      3
    )
  );
  const y = new Se(_, d), g = this;
  this.enabled = !1, this.autoUpdate = !0, this.needsUpdate = !1, this.type = cl;
  let m = this.type;
  this.render = function(v, x, A) {
    if (g.enabled === !1 || g.autoUpdate === !1 && g.needsUpdate === !1 || v.length === 0) return;
    const M = i.getRenderTarget(), S = i.getActiveCubeFace(), R = i.getActiveMipmapLevel(), P = i.state;
    P.setBlending(ai), P.buffers.depth.getReversed() === !0 ? P.buffers.color.setClear(0, 0, 0, 0) : P.buffers.color.setClear(1, 1, 1, 1), P.buffers.depth.setTest(!0), P.setScissorTest(!1);
    const O = m !== On && this.type === On, D = m === On && this.type !== On;
    for (let N = 0, F = v.length; N < F; N++) {
      const $ = v[N], U = $.shadow;
      if (U === void 0) {
        console.warn("THREE.WebGLShadowMap:", $, "has no shadow.");
        continue;
      }
      if (U.autoUpdate === !1 && U.needsUpdate === !1) continue;
      r.copy(U.mapSize);
      const z = U.getFrameExtents();
      if (r.multiply(z), s.copy(U.mapSize), (r.x > u || r.y > u) && (r.x > u && (s.x = Math.floor(u / z.x), r.x = s.x * z.x, U.mapSize.x = s.x), r.y > u && (s.y = Math.floor(u / z.y), r.y = s.y * z.y, U.mapSize.y = s.y)), U.map === null || O === !0 || D === !0) {
        const B = this.type !== On ? { minFilter: Ze, magFilter: Ze } : {};
        U.map !== null && U.map.dispose(), U.map = new Di(r.x, r.y, B), U.map.texture.name = $.name + ".shadowMap", U.camera.updateProjectionMatrix();
      }
      i.setRenderTarget(U.map), i.clear();
      const G = U.getViewportCount();
      for (let B = 0; B < G; B++) {
        const X = U.getViewport(B);
        a.set(
          s.x * X.x,
          s.y * X.y,
          s.x * X.z,
          s.y * X.w
        ), P.viewport(a), U.updateMatrices($, B), n = U.getFrustum(), E(x, A, U.camera, $, this.type);
      }
      U.isPointLightShadow !== !0 && this.type === On && b(U, A), U.needsUpdate = !1;
    }
    m = this.type, g.needsUpdate = !1, i.setRenderTarget(M, S, R);
  };
  function b(v, x) {
    const A = t.update(y);
    d.defines.VSM_SAMPLES !== v.blurSamples && (d.defines.VSM_SAMPLES = v.blurSamples, p.defines.VSM_SAMPLES = v.blurSamples, d.needsUpdate = !0, p.needsUpdate = !0), v.mapPass === null && (v.mapPass = new Di(r.x, r.y)), d.uniforms.shadow_pass.value = v.map.texture, d.uniforms.resolution.value = v.mapSize, d.uniforms.radius.value = v.radius, i.setRenderTarget(v.mapPass), i.clear(), i.renderBufferDirect(x, null, A, d, y, null), p.uniforms.shadow_pass.value = v.mapPass.texture, p.uniforms.resolution.value = v.mapSize, p.uniforms.radius.value = v.radius, i.setRenderTarget(v.map), i.clear(), i.renderBufferDirect(x, null, A, p, y, null);
  }
  function T(v, x, A, M) {
    let S = null;
    const R = A.isPointLight === !0 ? v.customDistanceMaterial : v.customDepthMaterial;
    if (R !== void 0)
      S = R;
    else if (S = A.isPointLight === !0 ? c : o, i.localClippingEnabled && x.clipShadows === !0 && Array.isArray(x.clippingPlanes) && x.clippingPlanes.length !== 0 || x.displacementMap && x.displacementScale !== 0 || x.alphaMap && x.alphaTest > 0 || x.map && x.alphaTest > 0 || x.alphaToCoverage === !0) {
      const P = S.uuid, O = x.uuid;
      let D = l[P];
      D === void 0 && (D = {}, l[P] = D);
      let N = D[O];
      N === void 0 && (N = S.clone(), D[O] = N, x.addEventListener("dispose", h)), S = N;
    }
    if (S.visible = x.visible, S.wireframe = x.wireframe, M === On ? S.side = x.shadowSide !== null ? x.shadowSide : x.side : S.side = x.shadowSide !== null ? x.shadowSide : f[x.side], S.alphaMap = x.alphaMap, S.alphaTest = x.alphaToCoverage === !0 ? 0.5 : x.alphaTest, S.map = x.map, S.clipShadows = x.clipShadows, S.clippingPlanes = x.clippingPlanes, S.clipIntersection = x.clipIntersection, S.displacementMap = x.displacementMap, S.displacementScale = x.displacementScale, S.displacementBias = x.displacementBias, S.wireframeLinewidth = x.wireframeLinewidth, S.linewidth = x.linewidth, A.isPointLight === !0 && S.isMeshDistanceMaterial === !0) {
      const P = i.properties.get(S);
      P.light = A;
    }
    return S;
  }
  function E(v, x, A, M, S) {
    if (v.visible === !1) return;
    if (v.layers.test(x.layers) && (v.isMesh || v.isLine || v.isPoints) && (v.castShadow || v.receiveShadow && S === On) && (!v.frustumCulled || n.intersectsObject(v))) {
      v.modelViewMatrix.multiplyMatrices(A.matrixWorldInverse, v.matrixWorld);
      const O = t.update(v), D = v.material;
      if (Array.isArray(D)) {
        const N = O.groups;
        for (let F = 0, $ = N.length; F < $; F++) {
          const U = N[F], z = D[U.materialIndex];
          if (z && z.visible) {
            const G = T(v, z, M, S);
            v.onBeforeShadow(i, v, x, A, O, G, U), i.renderBufferDirect(A, null, O, G, v, U), v.onAfterShadow(i, v, x, A, O, G, U);
          }
        }
      } else if (D.visible) {
        const N = T(v, D, M, S);
        v.onBeforeShadow(i, v, x, A, O, N, null), i.renderBufferDirect(A, null, O, N, v, null), v.onAfterShadow(i, v, x, A, O, N, null);
      }
    }
    const P = v.children;
    for (let O = 0, D = P.length; O < D; O++)
      E(P[O], x, A, M, S);
  }
  function h(v) {
    v.target.removeEventListener("dispose", h);
    for (const A in l) {
      const M = l[A], S = v.target.uuid;
      S in M && (M[S].dispose(), delete M[S]);
    }
  }
}
const wm = {
  [ka]: Ha,
  [Ga]: Xa,
  [Va]: qa,
  [lr]: Wa,
  [Ha]: ka,
  [Xa]: Ga,
  [qa]: Va,
  [Wa]: lr
};
function Rm(i, t) {
  function e() {
    let k = !1;
    const mt = new xe();
    let bt = null;
    const Tt = new xe(0, 0, 0, 0);
    return {
      setMask: function(rt) {
        bt !== rt && !k && (i.colorMask(rt, rt, rt, rt), bt = rt);
      },
      setLocked: function(rt) {
        k = rt;
      },
      setClear: function(rt, st, Dt, Ft, Jt) {
        Jt === !0 && (rt *= Ft, st *= Ft, Dt *= Ft), mt.set(rt, st, Dt, Ft), Tt.equals(mt) === !1 && (i.clearColor(rt, st, Dt, Ft), Tt.copy(mt));
      },
      reset: function() {
        k = !1, bt = null, Tt.set(-1, 0, 0, 0);
      }
    };
  }
  function n() {
    let k = !1, mt = !1, bt = null, Tt = null, rt = null;
    return {
      setReversed: function(st) {
        if (mt !== st) {
          const Dt = t.get("EXT_clip_control");
          st ? Dt.clipControlEXT(Dt.LOWER_LEFT_EXT, Dt.ZERO_TO_ONE_EXT) : Dt.clipControlEXT(Dt.LOWER_LEFT_EXT, Dt.NEGATIVE_ONE_TO_ONE_EXT), mt = st;
          const Ft = rt;
          rt = null, this.setClear(Ft);
        }
      },
      getReversed: function() {
        return mt;
      },
      setTest: function(st) {
        st ? et(i.DEPTH_TEST) : gt(i.DEPTH_TEST);
      },
      setMask: function(st) {
        bt !== st && !k && (i.depthMask(st), bt = st);
      },
      setFunc: function(st) {
        if (mt && (st = wm[st]), Tt !== st) {
          switch (st) {
            case ka:
              i.depthFunc(i.NEVER);
              break;
            case Ha:
              i.depthFunc(i.ALWAYS);
              break;
            case Ga:
              i.depthFunc(i.LESS);
              break;
            case lr:
              i.depthFunc(i.LEQUAL);
              break;
            case Va:
              i.depthFunc(i.EQUAL);
              break;
            case Wa:
              i.depthFunc(i.GEQUAL);
              break;
            case Xa:
              i.depthFunc(i.GREATER);
              break;
            case qa:
              i.depthFunc(i.NOTEQUAL);
              break;
            default:
              i.depthFunc(i.LEQUAL);
          }
          Tt = st;
        }
      },
      setLocked: function(st) {
        k = st;
      },
      setClear: function(st) {
        rt !== st && (mt && (st = 1 - st), i.clearDepth(st), rt = st);
      },
      reset: function() {
        k = !1, bt = null, Tt = null, rt = null, mt = !1;
      }
    };
  }
  function r() {
    let k = !1, mt = null, bt = null, Tt = null, rt = null, st = null, Dt = null, Ft = null, Jt = null;
    return {
      setTest: function($t) {
        k || ($t ? et(i.STENCIL_TEST) : gt(i.STENCIL_TEST));
      },
      setMask: function($t) {
        mt !== $t && !k && (i.stencilMask($t), mt = $t);
      },
      setFunc: function($t, fe, oe) {
        (bt !== $t || Tt !== fe || rt !== oe) && (i.stencilFunc($t, fe, oe), bt = $t, Tt = fe, rt = oe);
      },
      setOp: function($t, fe, oe) {
        (st !== $t || Dt !== fe || Ft !== oe) && (i.stencilOp($t, fe, oe), st = $t, Dt = fe, Ft = oe);
      },
      setLocked: function($t) {
        k = $t;
      },
      setClear: function($t) {
        Jt !== $t && (i.clearStencil($t), Jt = $t);
      },
      reset: function() {
        k = !1, mt = null, bt = null, Tt = null, rt = null, st = null, Dt = null, Ft = null, Jt = null;
      }
    };
  }
  const s = new e(), a = new n(), o = new r(), c = /* @__PURE__ */ new WeakMap(), l = /* @__PURE__ */ new WeakMap();
  let u = {}, f = {}, d = /* @__PURE__ */ new WeakMap(), p = [], _ = null, y = !1, g = null, m = null, b = null, T = null, E = null, h = null, v = null, x = new ee(0, 0, 0), A = 0, M = !1, S = null, R = null, P = null, O = null, D = null;
  const N = i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS);
  let F = !1, $ = 0;
  const U = i.getParameter(i.VERSION);
  U.indexOf("WebGL") !== -1 ? ($ = parseFloat(/^WebGL (\d)/.exec(U)[1]), F = $ >= 1) : U.indexOf("OpenGL ES") !== -1 && ($ = parseFloat(/^OpenGL ES (\d)/.exec(U)[1]), F = $ >= 2);
  let z = null, G = {};
  const B = i.getParameter(i.SCISSOR_BOX), X = i.getParameter(i.VIEWPORT), q = new xe().fromArray(B), xt = new xe().fromArray(X);
  function Et(k, mt, bt, Tt) {
    const rt = new Uint8Array(4), st = i.createTexture();
    i.bindTexture(k, st), i.texParameteri(k, i.TEXTURE_MIN_FILTER, i.NEAREST), i.texParameteri(k, i.TEXTURE_MAG_FILTER, i.NEAREST);
    for (let Dt = 0; Dt < bt; Dt++)
      k === i.TEXTURE_3D || k === i.TEXTURE_2D_ARRAY ? i.texImage3D(mt, 0, i.RGBA, 1, 1, Tt, 0, i.RGBA, i.UNSIGNED_BYTE, rt) : i.texImage2D(mt + Dt, 0, i.RGBA, 1, 1, 0, i.RGBA, i.UNSIGNED_BYTE, rt);
    return st;
  }
  const J = {};
  J[i.TEXTURE_2D] = Et(i.TEXTURE_2D, i.TEXTURE_2D, 1), J[i.TEXTURE_CUBE_MAP] = Et(i.TEXTURE_CUBE_MAP, i.TEXTURE_CUBE_MAP_POSITIVE_X, 6), J[i.TEXTURE_2D_ARRAY] = Et(i.TEXTURE_2D_ARRAY, i.TEXTURE_2D_ARRAY, 1, 1), J[i.TEXTURE_3D] = Et(i.TEXTURE_3D, i.TEXTURE_3D, 1, 1), s.setClear(0, 0, 0, 1), a.setClear(1), o.setClear(0), et(i.DEPTH_TEST), a.setFunc(lr), ft(!1), ot(Qo), et(i.CULL_FACE), It(ai);
  function et(k) {
    u[k] !== !0 && (i.enable(k), u[k] = !0);
  }
  function gt(k) {
    u[k] !== !1 && (i.disable(k), u[k] = !1);
  }
  function Nt(k, mt) {
    return f[k] !== mt ? (i.bindFramebuffer(k, mt), f[k] = mt, k === i.DRAW_FRAMEBUFFER && (f[i.FRAMEBUFFER] = mt), k === i.FRAMEBUFFER && (f[i.DRAW_FRAMEBUFFER] = mt), !0) : !1;
  }
  function it(k, mt) {
    let bt = p, Tt = !1;
    if (k) {
      bt = d.get(mt), bt === void 0 && (bt = [], d.set(mt, bt));
      const rt = k.textures;
      if (bt.length !== rt.length || bt[0] !== i.COLOR_ATTACHMENT0) {
        for (let st = 0, Dt = rt.length; st < Dt; st++)
          bt[st] = i.COLOR_ATTACHMENT0 + st;
        bt.length = rt.length, Tt = !0;
      }
    } else
      bt[0] !== i.BACK && (bt[0] = i.BACK, Tt = !0);
    Tt && i.drawBuffers(bt);
  }
  function _t(k) {
    return _ !== k ? (i.useProgram(k), _ = k, !0) : !1;
  }
  const vt = {
    [Ai]: i.FUNC_ADD,
    [_u]: i.FUNC_SUBTRACT,
    [vu]: i.FUNC_REVERSE_SUBTRACT
  };
  vt[xu] = i.MIN, vt[Mu] = i.MAX;
  const L = {
    [yu]: i.ZERO,
    [Su]: i.ONE,
    [Eu]: i.SRC_COLOR,
    [Ba]: i.SRC_ALPHA,
    [Cu]: i.SRC_ALPHA_SATURATE,
    [wu]: i.DST_COLOR,
    [Tu]: i.DST_ALPHA,
    [bu]: i.ONE_MINUS_SRC_COLOR,
    [za]: i.ONE_MINUS_SRC_ALPHA,
    [Ru]: i.ONE_MINUS_DST_COLOR,
    [Au]: i.ONE_MINUS_DST_ALPHA,
    [Pu]: i.CONSTANT_COLOR,
    [Lu]: i.ONE_MINUS_CONSTANT_COLOR,
    [Du]: i.CONSTANT_ALPHA,
    [Iu]: i.ONE_MINUS_CONSTANT_ALPHA
  };
  function It(k, mt, bt, Tt, rt, st, Dt, Ft, Jt, $t) {
    if (k === ai) {
      y === !0 && (gt(i.BLEND), y = !1);
      return;
    }
    if (y === !1 && (et(i.BLEND), y = !0), k !== gu) {
      if (k !== g || $t !== M) {
        if ((m !== Ai || E !== Ai) && (i.blendEquation(i.FUNC_ADD), m = Ai, E = Ai), $t)
          switch (k) {
            case or:
              i.blendFuncSeparate(i.ONE, i.ONE_MINUS_SRC_ALPHA, i.ONE, i.ONE_MINUS_SRC_ALPHA);
              break;
            case jo:
              i.blendFunc(i.ONE, i.ONE);
              break;
            case tc:
              i.blendFuncSeparate(i.ZERO, i.ONE_MINUS_SRC_COLOR, i.ZERO, i.ONE);
              break;
            case ec:
              i.blendFuncSeparate(i.DST_COLOR, i.ONE_MINUS_SRC_ALPHA, i.ZERO, i.ONE);
              break;
            default:
              console.error("THREE.WebGLState: Invalid blending: ", k);
              break;
          }
        else
          switch (k) {
            case or:
              i.blendFuncSeparate(i.SRC_ALPHA, i.ONE_MINUS_SRC_ALPHA, i.ONE, i.ONE_MINUS_SRC_ALPHA);
              break;
            case jo:
              i.blendFuncSeparate(i.SRC_ALPHA, i.ONE, i.ONE, i.ONE);
              break;
            case tc:
              console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");
              break;
            case ec:
              console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");
              break;
            default:
              console.error("THREE.WebGLState: Invalid blending: ", k);
              break;
          }
        b = null, T = null, h = null, v = null, x.set(0, 0, 0), A = 0, g = k, M = $t;
      }
      return;
    }
    rt = rt || mt, st = st || bt, Dt = Dt || Tt, (mt !== m || rt !== E) && (i.blendEquationSeparate(vt[mt], vt[rt]), m = mt, E = rt), (bt !== b || Tt !== T || st !== h || Dt !== v) && (i.blendFuncSeparate(L[bt], L[Tt], L[st], L[Dt]), b = bt, T = Tt, h = st, v = Dt), (Ft.equals(x) === !1 || Jt !== A) && (i.blendColor(Ft.r, Ft.g, Ft.b, Jt), x.copy(Ft), A = Jt), g = k, M = !1;
  }
  function lt(k, mt) {
    k.side === zn ? gt(i.CULL_FACE) : et(i.CULL_FACE);
    let bt = k.side === Ve;
    mt && (bt = !bt), ft(bt), k.blending === or && k.transparent === !1 ? It(ai) : It(k.blending, k.blendEquation, k.blendSrc, k.blendDst, k.blendEquationAlpha, k.blendSrcAlpha, k.blendDstAlpha, k.blendColor, k.blendAlpha, k.premultipliedAlpha), a.setFunc(k.depthFunc), a.setTest(k.depthTest), a.setMask(k.depthWrite), s.setMask(k.colorWrite);
    const Tt = k.stencilWrite;
    o.setTest(Tt), Tt && (o.setMask(k.stencilWriteMask), o.setFunc(k.stencilFunc, k.stencilRef, k.stencilFuncMask), o.setOp(k.stencilFail, k.stencilZFail, k.stencilZPass)), St(k.polygonOffset, k.polygonOffsetFactor, k.polygonOffsetUnits), k.alphaToCoverage === !0 ? et(i.SAMPLE_ALPHA_TO_COVERAGE) : gt(i.SAMPLE_ALPHA_TO_COVERAGE);
  }
  function ft(k) {
    S !== k && (k ? i.frontFace(i.CW) : i.frontFace(i.CCW), S = k);
  }
  function ot(k) {
    k !== du ? (et(i.CULL_FACE), k !== R && (k === Qo ? i.cullFace(i.BACK) : k === pu ? i.cullFace(i.FRONT) : i.cullFace(i.FRONT_AND_BACK))) : gt(i.CULL_FACE), R = k;
  }
  function zt(k) {
    k !== P && (F && i.lineWidth(k), P = k);
  }
  function St(k, mt, bt) {
    k ? (et(i.POLYGON_OFFSET_FILL), (O !== mt || D !== bt) && (i.polygonOffset(mt, bt), O = mt, D = bt)) : gt(i.POLYGON_OFFSET_FILL);
  }
  function Ht(k) {
    k ? et(i.SCISSOR_TEST) : gt(i.SCISSOR_TEST);
  }
  function ne(k) {
    k === void 0 && (k = i.TEXTURE0 + N - 1), z !== k && (i.activeTexture(k), z = k);
  }
  function ie(k, mt, bt) {
    bt === void 0 && (z === null ? bt = i.TEXTURE0 + N - 1 : bt = z);
    let Tt = G[bt];
    Tt === void 0 && (Tt = { type: void 0, texture: void 0 }, G[bt] = Tt), (Tt.type !== k || Tt.texture !== mt) && (z !== bt && (i.activeTexture(bt), z = bt), i.bindTexture(k, mt || J[k]), Tt.type = k, Tt.texture = mt);
  }
  function I() {
    const k = G[z];
    k !== void 0 && k.type !== void 0 && (i.bindTexture(k.type, null), k.type = void 0, k.texture = void 0);
  }
  function w() {
    try {
      i.compressedTexImage2D(...arguments);
    } catch (k) {
      console.error("THREE.WebGLState:", k);
    }
  }
  function Y() {
    try {
      i.compressedTexImage3D(...arguments);
    } catch (k) {
      console.error("THREE.WebGLState:", k);
    }
  }
  function tt() {
    try {
      i.texSubImage2D(...arguments);
    } catch (k) {
      console.error("THREE.WebGLState:", k);
    }
  }
  function ut() {
    try {
      i.texSubImage3D(...arguments);
    } catch (k) {
      console.error("THREE.WebGLState:", k);
    }
  }
  function nt() {
    try {
      i.compressedTexSubImage2D(...arguments);
    } catch (k) {
      console.error("THREE.WebGLState:", k);
    }
  }
  function at() {
    try {
      i.compressedTexSubImage3D(...arguments);
    } catch (k) {
      console.error("THREE.WebGLState:", k);
    }
  }
  function j() {
    try {
      i.texStorage2D(...arguments);
    } catch (k) {
      console.error("THREE.WebGLState:", k);
    }
  }
  function yt() {
    try {
      i.texStorage3D(...arguments);
    } catch (k) {
      console.error("THREE.WebGLState:", k);
    }
  }
  function ct() {
    try {
      i.texImage2D(...arguments);
    } catch (k) {
      console.error("THREE.WebGLState:", k);
    }
  }
  function ht() {
    try {
      i.texImage3D(...arguments);
    } catch (k) {
      console.error("THREE.WebGLState:", k);
    }
  }
  function wt(k) {
    q.equals(k) === !1 && (i.scissor(k.x, k.y, k.z, k.w), q.copy(k));
  }
  function At(k) {
    xt.equals(k) === !1 && (i.viewport(k.x, k.y, k.z, k.w), xt.copy(k));
  }
  function Lt(k, mt) {
    let bt = l.get(mt);
    bt === void 0 && (bt = /* @__PURE__ */ new WeakMap(), l.set(mt, bt));
    let Tt = bt.get(k);
    Tt === void 0 && (Tt = i.getUniformBlockIndex(mt, k.name), bt.set(k, Tt));
  }
  function Mt(k, mt) {
    const Tt = l.get(mt).get(k);
    c.get(mt) !== Tt && (i.uniformBlockBinding(mt, Tt, k.__bindingPointIndex), c.set(mt, Tt));
  }
  function Yt() {
    i.disable(i.BLEND), i.disable(i.CULL_FACE), i.disable(i.DEPTH_TEST), i.disable(i.POLYGON_OFFSET_FILL), i.disable(i.SCISSOR_TEST), i.disable(i.STENCIL_TEST), i.disable(i.SAMPLE_ALPHA_TO_COVERAGE), i.blendEquation(i.FUNC_ADD), i.blendFunc(i.ONE, i.ZERO), i.blendFuncSeparate(i.ONE, i.ZERO, i.ONE, i.ZERO), i.blendColor(0, 0, 0, 0), i.colorMask(!0, !0, !0, !0), i.clearColor(0, 0, 0, 0), i.depthMask(!0), i.depthFunc(i.LESS), a.setReversed(!1), i.clearDepth(1), i.stencilMask(4294967295), i.stencilFunc(i.ALWAYS, 0, 4294967295), i.stencilOp(i.KEEP, i.KEEP, i.KEEP), i.clearStencil(0), i.cullFace(i.BACK), i.frontFace(i.CCW), i.polygonOffset(0, 0), i.activeTexture(i.TEXTURE0), i.bindFramebuffer(i.FRAMEBUFFER, null), i.bindFramebuffer(i.DRAW_FRAMEBUFFER, null), i.bindFramebuffer(i.READ_FRAMEBUFFER, null), i.useProgram(null), i.lineWidth(1), i.scissor(0, 0, i.canvas.width, i.canvas.height), i.viewport(0, 0, i.canvas.width, i.canvas.height), u = {}, z = null, G = {}, f = {}, d = /* @__PURE__ */ new WeakMap(), p = [], _ = null, y = !1, g = null, m = null, b = null, T = null, E = null, h = null, v = null, x = new ee(0, 0, 0), A = 0, M = !1, S = null, R = null, P = null, O = null, D = null, q.set(0, 0, i.canvas.width, i.canvas.height), xt.set(0, 0, i.canvas.width, i.canvas.height), s.reset(), a.reset(), o.reset();
  }
  return {
    buffers: {
      color: s,
      depth: a,
      stencil: o
    },
    enable: et,
    disable: gt,
    bindFramebuffer: Nt,
    drawBuffers: it,
    useProgram: _t,
    setBlending: It,
    setMaterial: lt,
    setFlipSided: ft,
    setCullFace: ot,
    setLineWidth: zt,
    setPolygonOffset: St,
    setScissorTest: Ht,
    activeTexture: ne,
    bindTexture: ie,
    unbindTexture: I,
    compressedTexImage2D: w,
    compressedTexImage3D: Y,
    texImage2D: ct,
    texImage3D: ht,
    updateUBOMapping: Lt,
    uniformBlockBinding: Mt,
    texStorage2D: j,
    texStorage3D: yt,
    texSubImage2D: tt,
    texSubImage3D: ut,
    compressedTexSubImage2D: nt,
    compressedTexSubImage3D: at,
    scissor: wt,
    viewport: At,
    reset: Yt
  };
}
function Cm(i, t, e, n, r, s, a) {
  const o = t.has("WEBGL_multisampled_render_to_texture") ? t.get("WEBGL_multisampled_render_to_texture") : null, c = typeof navigator > "u" ? !1 : /OculusBrowser/g.test(navigator.userAgent), l = new qt(), u = /* @__PURE__ */ new WeakMap();
  let f;
  const d = /* @__PURE__ */ new WeakMap();
  let p = !1;
  try {
    p = typeof OffscreenCanvas < "u" && new OffscreenCanvas(1, 1).getContext("2d") !== null;
  } catch {
  }
  function _(I, w) {
    return p ? (
      // eslint-disable-next-line compat/compat
      new OffscreenCanvas(I, w)
    ) : Hs("canvas");
  }
  function y(I, w, Y) {
    let tt = 1;
    const ut = ie(I);
    if ((ut.width > Y || ut.height > Y) && (tt = Y / Math.max(ut.width, ut.height)), tt < 1)
      if (typeof HTMLImageElement < "u" && I instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && I instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && I instanceof ImageBitmap || typeof VideoFrame < "u" && I instanceof VideoFrame) {
        const nt = Math.floor(tt * ut.width), at = Math.floor(tt * ut.height);
        f === void 0 && (f = _(nt, at));
        const j = w ? _(nt, at) : f;
        return j.width = nt, j.height = at, j.getContext("2d").drawImage(I, 0, 0, nt, at), console.warn("THREE.WebGLRenderer: Texture has been resized from (" + ut.width + "x" + ut.height + ") to (" + nt + "x" + at + ")."), j;
      } else
        return "data" in I && console.warn("THREE.WebGLRenderer: Image in DataTexture is too big (" + ut.width + "x" + ut.height + ")."), I;
    return I;
  }
  function g(I) {
    return I.generateMipmaps;
  }
  function m(I) {
    i.generateMipmap(I);
  }
  function b(I) {
    return I.isWebGLCubeRenderTarget ? i.TEXTURE_CUBE_MAP : I.isWebGL3DRenderTarget ? i.TEXTURE_3D : I.isWebGLArrayRenderTarget || I.isCompressedArrayTexture ? i.TEXTURE_2D_ARRAY : i.TEXTURE_2D;
  }
  function T(I, w, Y, tt, ut = !1) {
    if (I !== null) {
      if (i[I] !== void 0) return i[I];
      console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '" + I + "'");
    }
    let nt = w;
    if (w === i.RED && (Y === i.FLOAT && (nt = i.R32F), Y === i.HALF_FLOAT && (nt = i.R16F), Y === i.UNSIGNED_BYTE && (nt = i.R8)), w === i.RED_INTEGER && (Y === i.UNSIGNED_BYTE && (nt = i.R8UI), Y === i.UNSIGNED_SHORT && (nt = i.R16UI), Y === i.UNSIGNED_INT && (nt = i.R32UI), Y === i.BYTE && (nt = i.R8I), Y === i.SHORT && (nt = i.R16I), Y === i.INT && (nt = i.R32I)), w === i.RG && (Y === i.FLOAT && (nt = i.RG32F), Y === i.HALF_FLOAT && (nt = i.RG16F), Y === i.UNSIGNED_BYTE && (nt = i.RG8)), w === i.RG_INTEGER && (Y === i.UNSIGNED_BYTE && (nt = i.RG8UI), Y === i.UNSIGNED_SHORT && (nt = i.RG16UI), Y === i.UNSIGNED_INT && (nt = i.RG32UI), Y === i.BYTE && (nt = i.RG8I), Y === i.SHORT && (nt = i.RG16I), Y === i.INT && (nt = i.RG32I)), w === i.RGB_INTEGER && (Y === i.UNSIGNED_BYTE && (nt = i.RGB8UI), Y === i.UNSIGNED_SHORT && (nt = i.RGB16UI), Y === i.UNSIGNED_INT && (nt = i.RGB32UI), Y === i.BYTE && (nt = i.RGB8I), Y === i.SHORT && (nt = i.RGB16I), Y === i.INT && (nt = i.RGB32I)), w === i.RGBA_INTEGER && (Y === i.UNSIGNED_BYTE && (nt = i.RGBA8UI), Y === i.UNSIGNED_SHORT && (nt = i.RGBA16UI), Y === i.UNSIGNED_INT && (nt = i.RGBA32UI), Y === i.BYTE && (nt = i.RGBA8I), Y === i.SHORT && (nt = i.RGBA16I), Y === i.INT && (nt = i.RGBA32I)), w === i.RGB && (Y === i.UNSIGNED_INT_5_9_9_9_REV && (nt = i.RGB9_E5), Y === i.UNSIGNED_INT_10F_11F_11F_REV && (nt = i.R11F_G11F_B10F)), w === i.RGBA) {
      const at = ut ? zs : se.getTransfer(tt);
      Y === i.FLOAT && (nt = i.RGBA32F), Y === i.HALF_FLOAT && (nt = i.RGBA16F), Y === i.UNSIGNED_BYTE && (nt = at === le ? i.SRGB8_ALPHA8 : i.RGBA8), Y === i.UNSIGNED_SHORT_4_4_4_4 && (nt = i.RGBA4), Y === i.UNSIGNED_SHORT_5_5_5_1 && (nt = i.RGB5_A1);
    }
    return (nt === i.R16F || nt === i.R32F || nt === i.RG16F || nt === i.RG32F || nt === i.RGBA16F || nt === i.RGBA32F) && t.get("EXT_color_buffer_float"), nt;
  }
  function E(I, w) {
    let Y;
    return I ? w === null || w === Li || w === Vr ? Y = i.DEPTH24_STENCIL8 : w === bn ? Y = i.DEPTH32F_STENCIL8 : w === Gr && (Y = i.DEPTH24_STENCIL8, console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")) : w === null || w === Li || w === Vr ? Y = i.DEPTH_COMPONENT24 : w === bn ? Y = i.DEPTH_COMPONENT32F : w === Gr && (Y = i.DEPTH_COMPONENT16), Y;
  }
  function h(I, w) {
    return g(I) === !0 || I.isFramebufferTexture && I.minFilter !== Ze && I.minFilter !== En ? Math.log2(Math.max(w.width, w.height)) + 1 : I.mipmaps !== void 0 && I.mipmaps.length > 0 ? I.mipmaps.length : I.isCompressedTexture && Array.isArray(I.image) ? w.mipmaps.length : 1;
  }
  function v(I) {
    const w = I.target;
    w.removeEventListener("dispose", v), A(w), w.isVideoTexture && u.delete(w);
  }
  function x(I) {
    const w = I.target;
    w.removeEventListener("dispose", x), S(w);
  }
  function A(I) {
    const w = n.get(I);
    if (w.__webglInit === void 0) return;
    const Y = I.source, tt = d.get(Y);
    if (tt) {
      const ut = tt[w.__cacheKey];
      ut.usedTimes--, ut.usedTimes === 0 && M(I), Object.keys(tt).length === 0 && d.delete(Y);
    }
    n.remove(I);
  }
  function M(I) {
    const w = n.get(I);
    i.deleteTexture(w.__webglTexture);
    const Y = I.source, tt = d.get(Y);
    delete tt[w.__cacheKey], a.memory.textures--;
  }
  function S(I) {
    const w = n.get(I);
    if (I.depthTexture && (I.depthTexture.dispose(), n.remove(I.depthTexture)), I.isWebGLCubeRenderTarget)
      for (let tt = 0; tt < 6; tt++) {
        if (Array.isArray(w.__webglFramebuffer[tt]))
          for (let ut = 0; ut < w.__webglFramebuffer[tt].length; ut++) i.deleteFramebuffer(w.__webglFramebuffer[tt][ut]);
        else
          i.deleteFramebuffer(w.__webglFramebuffer[tt]);
        w.__webglDepthbuffer && i.deleteRenderbuffer(w.__webglDepthbuffer[tt]);
      }
    else {
      if (Array.isArray(w.__webglFramebuffer))
        for (let tt = 0; tt < w.__webglFramebuffer.length; tt++) i.deleteFramebuffer(w.__webglFramebuffer[tt]);
      else
        i.deleteFramebuffer(w.__webglFramebuffer);
      if (w.__webglDepthbuffer && i.deleteRenderbuffer(w.__webglDepthbuffer), w.__webglMultisampledFramebuffer && i.deleteFramebuffer(w.__webglMultisampledFramebuffer), w.__webglColorRenderbuffer)
        for (let tt = 0; tt < w.__webglColorRenderbuffer.length; tt++)
          w.__webglColorRenderbuffer[tt] && i.deleteRenderbuffer(w.__webglColorRenderbuffer[tt]);
      w.__webglDepthRenderbuffer && i.deleteRenderbuffer(w.__webglDepthRenderbuffer);
    }
    const Y = I.textures;
    for (let tt = 0, ut = Y.length; tt < ut; tt++) {
      const nt = n.get(Y[tt]);
      nt.__webglTexture && (i.deleteTexture(nt.__webglTexture), a.memory.textures--), n.remove(Y[tt]);
    }
    n.remove(I);
  }
  let R = 0;
  function P() {
    R = 0;
  }
  function O() {
    const I = R;
    return I >= r.maxTextures && console.warn("THREE.WebGLTextures: Trying to use " + I + " texture units while this GPU supports only " + r.maxTextures), R += 1, I;
  }
  function D(I) {
    const w = [];
    return w.push(I.wrapS), w.push(I.wrapT), w.push(I.wrapR || 0), w.push(I.magFilter), w.push(I.minFilter), w.push(I.anisotropy), w.push(I.internalFormat), w.push(I.format), w.push(I.type), w.push(I.generateMipmaps), w.push(I.premultiplyAlpha), w.push(I.flipY), w.push(I.unpackAlignment), w.push(I.colorSpace), w.join();
  }
  function N(I, w) {
    const Y = n.get(I);
    if (I.isVideoTexture && Ht(I), I.isRenderTargetTexture === !1 && I.isExternalTexture !== !0 && I.version > 0 && Y.__version !== I.version) {
      const tt = I.image;
      if (tt === null)
        console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");
      else if (tt.complete === !1)
        console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");
      else {
        J(Y, I, w);
        return;
      }
    } else I.isExternalTexture && (Y.__webglTexture = I.sourceTexture ? I.sourceTexture : null);
    e.bindTexture(i.TEXTURE_2D, Y.__webglTexture, i.TEXTURE0 + w);
  }
  function F(I, w) {
    const Y = n.get(I);
    if (I.isRenderTargetTexture === !1 && I.version > 0 && Y.__version !== I.version) {
      J(Y, I, w);
      return;
    }
    e.bindTexture(i.TEXTURE_2D_ARRAY, Y.__webglTexture, i.TEXTURE0 + w);
  }
  function $(I, w) {
    const Y = n.get(I);
    if (I.isRenderTargetTexture === !1 && I.version > 0 && Y.__version !== I.version) {
      J(Y, I, w);
      return;
    }
    e.bindTexture(i.TEXTURE_3D, Y.__webglTexture, i.TEXTURE0 + w);
  }
  function U(I, w) {
    const Y = n.get(I);
    if (I.version > 0 && Y.__version !== I.version) {
      et(Y, I, w);
      return;
    }
    e.bindTexture(i.TEXTURE_CUBE_MAP, Y.__webglTexture, i.TEXTURE0 + w);
  }
  const z = {
    [Ka]: i.REPEAT,
    [Ri]: i.CLAMP_TO_EDGE,
    [Bs]: i.MIRRORED_REPEAT
  }, G = {
    [Ze]: i.NEAREST,
    [Vu]: i.NEAREST_MIPMAP_NEAREST,
    [as]: i.NEAREST_MIPMAP_LINEAR,
    [En]: i.LINEAR,
    [ta]: i.LINEAR_MIPMAP_NEAREST,
    [Ci]: i.LINEAR_MIPMAP_LINEAR
  }, B = {
    [$u]: i.NEVER,
    [th]: i.ALWAYS,
    [Ku]: i.LESS,
    [vl]: i.LEQUAL,
    [Zu]: i.EQUAL,
    [ju]: i.GEQUAL,
    [Ju]: i.GREATER,
    [Qu]: i.NOTEQUAL
  };
  function X(I, w) {
    if (w.type === bn && t.has("OES_texture_float_linear") === !1 && (w.magFilter === En || w.magFilter === ta || w.magFilter === as || w.magFilter === Ci || w.minFilter === En || w.minFilter === ta || w.minFilter === as || w.minFilter === Ci) && console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."), i.texParameteri(I, i.TEXTURE_WRAP_S, z[w.wrapS]), i.texParameteri(I, i.TEXTURE_WRAP_T, z[w.wrapT]), (I === i.TEXTURE_3D || I === i.TEXTURE_2D_ARRAY) && i.texParameteri(I, i.TEXTURE_WRAP_R, z[w.wrapR]), i.texParameteri(I, i.TEXTURE_MAG_FILTER, G[w.magFilter]), i.texParameteri(I, i.TEXTURE_MIN_FILTER, G[w.minFilter]), w.compareFunction && (i.texParameteri(I, i.TEXTURE_COMPARE_MODE, i.COMPARE_REF_TO_TEXTURE), i.texParameteri(I, i.TEXTURE_COMPARE_FUNC, B[w.compareFunction])), t.has("EXT_texture_filter_anisotropic") === !0) {
      if (w.magFilter === Ze || w.minFilter !== as && w.minFilter !== Ci || w.type === bn && t.has("OES_texture_float_linear") === !1) return;
      if (w.anisotropy > 1 || n.get(w).__currentAnisotropy) {
        const Y = t.get("EXT_texture_filter_anisotropic");
        i.texParameterf(I, Y.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(w.anisotropy, r.getMaxAnisotropy())), n.get(w).__currentAnisotropy = w.anisotropy;
      }
    }
  }
  function q(I, w) {
    let Y = !1;
    I.__webglInit === void 0 && (I.__webglInit = !0, w.addEventListener("dispose", v));
    const tt = w.source;
    let ut = d.get(tt);
    ut === void 0 && (ut = {}, d.set(tt, ut));
    const nt = D(w);
    if (nt !== I.__cacheKey) {
      ut[nt] === void 0 && (ut[nt] = {
        texture: i.createTexture(),
        usedTimes: 0
      }, a.memory.textures++, Y = !0), ut[nt].usedTimes++;
      const at = ut[I.__cacheKey];
      at !== void 0 && (ut[I.__cacheKey].usedTimes--, at.usedTimes === 0 && M(w)), I.__cacheKey = nt, I.__webglTexture = ut[nt].texture;
    }
    return Y;
  }
  function xt(I, w, Y) {
    return Math.floor(Math.floor(I / Y) / w);
  }
  function Et(I, w, Y, tt) {
    const nt = I.updateRanges;
    if (nt.length === 0)
      e.texSubImage2D(i.TEXTURE_2D, 0, 0, 0, w.width, w.height, Y, tt, w.data);
    else {
      nt.sort((ht, wt) => ht.start - wt.start);
      let at = 0;
      for (let ht = 1; ht < nt.length; ht++) {
        const wt = nt[at], At = nt[ht], Lt = wt.start + wt.count, Mt = xt(At.start, w.width, 4), Yt = xt(wt.start, w.width, 4);
        At.start <= Lt + 1 && Mt === Yt && xt(At.start + At.count - 1, w.width, 4) === Mt ? wt.count = Math.max(
          wt.count,
          At.start + At.count - wt.start
        ) : (++at, nt[at] = At);
      }
      nt.length = at + 1;
      const j = i.getParameter(i.UNPACK_ROW_LENGTH), yt = i.getParameter(i.UNPACK_SKIP_PIXELS), ct = i.getParameter(i.UNPACK_SKIP_ROWS);
      i.pixelStorei(i.UNPACK_ROW_LENGTH, w.width);
      for (let ht = 0, wt = nt.length; ht < wt; ht++) {
        const At = nt[ht], Lt = Math.floor(At.start / 4), Mt = Math.ceil(At.count / 4), Yt = Lt % w.width, k = Math.floor(Lt / w.width), mt = Mt, bt = 1;
        i.pixelStorei(i.UNPACK_SKIP_PIXELS, Yt), i.pixelStorei(i.UNPACK_SKIP_ROWS, k), e.texSubImage2D(i.TEXTURE_2D, 0, Yt, k, mt, bt, Y, tt, w.data);
      }
      I.clearUpdateRanges(), i.pixelStorei(i.UNPACK_ROW_LENGTH, j), i.pixelStorei(i.UNPACK_SKIP_PIXELS, yt), i.pixelStorei(i.UNPACK_SKIP_ROWS, ct);
    }
  }
  function J(I, w, Y) {
    let tt = i.TEXTURE_2D;
    (w.isDataArrayTexture || w.isCompressedArrayTexture) && (tt = i.TEXTURE_2D_ARRAY), w.isData3DTexture && (tt = i.TEXTURE_3D);
    const ut = q(I, w), nt = w.source;
    e.bindTexture(tt, I.__webglTexture, i.TEXTURE0 + Y);
    const at = n.get(nt);
    if (nt.version !== at.__version || ut === !0) {
      e.activeTexture(i.TEXTURE0 + Y);
      const j = se.getPrimaries(se.workingColorSpace), yt = w.colorSpace === ei ? null : se.getPrimaries(w.colorSpace), ct = w.colorSpace === ei || j === yt ? i.NONE : i.BROWSER_DEFAULT_WEBGL;
      i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL, w.flipY), i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL, w.premultiplyAlpha), i.pixelStorei(i.UNPACK_ALIGNMENT, w.unpackAlignment), i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL, ct);
      let ht = y(w.image, !1, r.maxTextureSize);
      ht = ne(w, ht);
      const wt = s.convert(w.format, w.colorSpace), At = s.convert(w.type);
      let Lt = T(w.internalFormat, wt, At, w.colorSpace, w.isVideoTexture);
      X(tt, w);
      let Mt;
      const Yt = w.mipmaps, k = w.isVideoTexture !== !0, mt = at.__version === void 0 || ut === !0, bt = nt.dataReady, Tt = h(w, ht);
      if (w.isDepthTexture)
        Lt = E(w.format === Xr, w.type), mt && (k ? e.texStorage2D(i.TEXTURE_2D, 1, Lt, ht.width, ht.height) : e.texImage2D(i.TEXTURE_2D, 0, Lt, ht.width, ht.height, 0, wt, At, null));
      else if (w.isDataTexture)
        if (Yt.length > 0) {
          k && mt && e.texStorage2D(i.TEXTURE_2D, Tt, Lt, Yt[0].width, Yt[0].height);
          for (let rt = 0, st = Yt.length; rt < st; rt++)
            Mt = Yt[rt], k ? bt && e.texSubImage2D(i.TEXTURE_2D, rt, 0, 0, Mt.width, Mt.height, wt, At, Mt.data) : e.texImage2D(i.TEXTURE_2D, rt, Lt, Mt.width, Mt.height, 0, wt, At, Mt.data);
          w.generateMipmaps = !1;
        } else
          k ? (mt && e.texStorage2D(i.TEXTURE_2D, Tt, Lt, ht.width, ht.height), bt && Et(w, ht, wt, At)) : e.texImage2D(i.TEXTURE_2D, 0, Lt, ht.width, ht.height, 0, wt, At, ht.data);
      else if (w.isCompressedTexture)
        if (w.isCompressedArrayTexture) {
          k && mt && e.texStorage3D(i.TEXTURE_2D_ARRAY, Tt, Lt, Yt[0].width, Yt[0].height, ht.depth);
          for (let rt = 0, st = Yt.length; rt < st; rt++)
            if (Mt = Yt[rt], w.format !== _n)
              if (wt !== null)
                if (k) {
                  if (bt)
                    if (w.layerUpdates.size > 0) {
                      const Dt = Ac(Mt.width, Mt.height, w.format, w.type);
                      for (const Ft of w.layerUpdates) {
                        const Jt = Mt.data.subarray(
                          Ft * Dt / Mt.data.BYTES_PER_ELEMENT,
                          (Ft + 1) * Dt / Mt.data.BYTES_PER_ELEMENT
                        );
                        e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY, rt, 0, 0, Ft, Mt.width, Mt.height, 1, wt, Jt);
                      }
                      w.clearLayerUpdates();
                    } else
                      e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY, rt, 0, 0, 0, Mt.width, Mt.height, ht.depth, wt, Mt.data);
                } else
                  e.compressedTexImage3D(i.TEXTURE_2D_ARRAY, rt, Lt, Mt.width, Mt.height, ht.depth, 0, Mt.data, 0, 0);
              else
                console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");
            else
              k ? bt && e.texSubImage3D(i.TEXTURE_2D_ARRAY, rt, 0, 0, 0, Mt.width, Mt.height, ht.depth, wt, At, Mt.data) : e.texImage3D(i.TEXTURE_2D_ARRAY, rt, Lt, Mt.width, Mt.height, ht.depth, 0, wt, At, Mt.data);
        } else {
          k && mt && e.texStorage2D(i.TEXTURE_2D, Tt, Lt, Yt[0].width, Yt[0].height);
          for (let rt = 0, st = Yt.length; rt < st; rt++)
            Mt = Yt[rt], w.format !== _n ? wt !== null ? k ? bt && e.compressedTexSubImage2D(i.TEXTURE_2D, rt, 0, 0, Mt.width, Mt.height, wt, Mt.data) : e.compressedTexImage2D(i.TEXTURE_2D, rt, Lt, Mt.width, Mt.height, 0, Mt.data) : console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()") : k ? bt && e.texSubImage2D(i.TEXTURE_2D, rt, 0, 0, Mt.width, Mt.height, wt, At, Mt.data) : e.texImage2D(i.TEXTURE_2D, rt, Lt, Mt.width, Mt.height, 0, wt, At, Mt.data);
        }
      else if (w.isDataArrayTexture)
        if (k) {
          if (mt && e.texStorage3D(i.TEXTURE_2D_ARRAY, Tt, Lt, ht.width, ht.height, ht.depth), bt)
            if (w.layerUpdates.size > 0) {
              const rt = Ac(ht.width, ht.height, w.format, w.type);
              for (const st of w.layerUpdates) {
                const Dt = ht.data.subarray(
                  st * rt / ht.data.BYTES_PER_ELEMENT,
                  (st + 1) * rt / ht.data.BYTES_PER_ELEMENT
                );
                e.texSubImage3D(i.TEXTURE_2D_ARRAY, 0, 0, 0, st, ht.width, ht.height, 1, wt, At, Dt);
              }
              w.clearLayerUpdates();
            } else
              e.texSubImage3D(i.TEXTURE_2D_ARRAY, 0, 0, 0, 0, ht.width, ht.height, ht.depth, wt, At, ht.data);
        } else
          e.texImage3D(i.TEXTURE_2D_ARRAY, 0, Lt, ht.width, ht.height, ht.depth, 0, wt, At, ht.data);
      else if (w.isData3DTexture)
        k ? (mt && e.texStorage3D(i.TEXTURE_3D, Tt, Lt, ht.width, ht.height, ht.depth), bt && e.texSubImage3D(i.TEXTURE_3D, 0, 0, 0, 0, ht.width, ht.height, ht.depth, wt, At, ht.data)) : e.texImage3D(i.TEXTURE_3D, 0, Lt, ht.width, ht.height, ht.depth, 0, wt, At, ht.data);
      else if (w.isFramebufferTexture) {
        if (mt)
          if (k)
            e.texStorage2D(i.TEXTURE_2D, Tt, Lt, ht.width, ht.height);
          else {
            let rt = ht.width, st = ht.height;
            for (let Dt = 0; Dt < Tt; Dt++)
              e.texImage2D(i.TEXTURE_2D, Dt, Lt, rt, st, 0, wt, At, null), rt >>= 1, st >>= 1;
          }
      } else if (Yt.length > 0) {
        if (k && mt) {
          const rt = ie(Yt[0]);
          e.texStorage2D(i.TEXTURE_2D, Tt, Lt, rt.width, rt.height);
        }
        for (let rt = 0, st = Yt.length; rt < st; rt++)
          Mt = Yt[rt], k ? bt && e.texSubImage2D(i.TEXTURE_2D, rt, 0, 0, wt, At, Mt) : e.texImage2D(i.TEXTURE_2D, rt, Lt, wt, At, Mt);
        w.generateMipmaps = !1;
      } else if (k) {
        if (mt) {
          const rt = ie(ht);
          e.texStorage2D(i.TEXTURE_2D, Tt, Lt, rt.width, rt.height);
        }
        bt && e.texSubImage2D(i.TEXTURE_2D, 0, 0, 0, wt, At, ht);
      } else
        e.texImage2D(i.TEXTURE_2D, 0, Lt, wt, At, ht);
      g(w) && m(tt), at.__version = nt.version, w.onUpdate && w.onUpdate(w);
    }
    I.__version = w.version;
  }
  function et(I, w, Y) {
    if (w.image.length !== 6) return;
    const tt = q(I, w), ut = w.source;
    e.bindTexture(i.TEXTURE_CUBE_MAP, I.__webglTexture, i.TEXTURE0 + Y);
    const nt = n.get(ut);
    if (ut.version !== nt.__version || tt === !0) {
      e.activeTexture(i.TEXTURE0 + Y);
      const at = se.getPrimaries(se.workingColorSpace), j = w.colorSpace === ei ? null : se.getPrimaries(w.colorSpace), yt = w.colorSpace === ei || at === j ? i.NONE : i.BROWSER_DEFAULT_WEBGL;
      i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL, w.flipY), i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL, w.premultiplyAlpha), i.pixelStorei(i.UNPACK_ALIGNMENT, w.unpackAlignment), i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL, yt);
      const ct = w.isCompressedTexture || w.image[0].isCompressedTexture, ht = w.image[0] && w.image[0].isDataTexture, wt = [];
      for (let st = 0; st < 6; st++)
        !ct && !ht ? wt[st] = y(w.image[st], !0, r.maxCubemapSize) : wt[st] = ht ? w.image[st].image : w.image[st], wt[st] = ne(w, wt[st]);
      const At = wt[0], Lt = s.convert(w.format, w.colorSpace), Mt = s.convert(w.type), Yt = T(w.internalFormat, Lt, Mt, w.colorSpace), k = w.isVideoTexture !== !0, mt = nt.__version === void 0 || tt === !0, bt = ut.dataReady;
      let Tt = h(w, At);
      X(i.TEXTURE_CUBE_MAP, w);
      let rt;
      if (ct) {
        k && mt && e.texStorage2D(i.TEXTURE_CUBE_MAP, Tt, Yt, At.width, At.height);
        for (let st = 0; st < 6; st++) {
          rt = wt[st].mipmaps;
          for (let Dt = 0; Dt < rt.length; Dt++) {
            const Ft = rt[Dt];
            w.format !== _n ? Lt !== null ? k ? bt && e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + st, Dt, 0, 0, Ft.width, Ft.height, Lt, Ft.data) : e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + st, Dt, Yt, Ft.width, Ft.height, 0, Ft.data) : console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()") : k ? bt && e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + st, Dt, 0, 0, Ft.width, Ft.height, Lt, Mt, Ft.data) : e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + st, Dt, Yt, Ft.width, Ft.height, 0, Lt, Mt, Ft.data);
          }
        }
      } else {
        if (rt = w.mipmaps, k && mt) {
          rt.length > 0 && Tt++;
          const st = ie(wt[0]);
          e.texStorage2D(i.TEXTURE_CUBE_MAP, Tt, Yt, st.width, st.height);
        }
        for (let st = 0; st < 6; st++)
          if (ht) {
            k ? bt && e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + st, 0, 0, 0, wt[st].width, wt[st].height, Lt, Mt, wt[st].data) : e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + st, 0, Yt, wt[st].width, wt[st].height, 0, Lt, Mt, wt[st].data);
            for (let Dt = 0; Dt < rt.length; Dt++) {
              const Jt = rt[Dt].image[st].image;
              k ? bt && e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + st, Dt + 1, 0, 0, Jt.width, Jt.height, Lt, Mt, Jt.data) : e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + st, Dt + 1, Yt, Jt.width, Jt.height, 0, Lt, Mt, Jt.data);
            }
          } else {
            k ? bt && e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + st, 0, 0, 0, Lt, Mt, wt[st]) : e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + st, 0, Yt, Lt, Mt, wt[st]);
            for (let Dt = 0; Dt < rt.length; Dt++) {
              const Ft = rt[Dt];
              k ? bt && e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + st, Dt + 1, 0, 0, Lt, Mt, Ft.image[st]) : e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + st, Dt + 1, Yt, Lt, Mt, Ft.image[st]);
            }
          }
      }
      g(w) && m(i.TEXTURE_CUBE_MAP), nt.__version = ut.version, w.onUpdate && w.onUpdate(w);
    }
    I.__version = w.version;
  }
  function gt(I, w, Y, tt, ut, nt) {
    const at = s.convert(Y.format, Y.colorSpace), j = s.convert(Y.type), yt = T(Y.internalFormat, at, j, Y.colorSpace), ct = n.get(w), ht = n.get(Y);
    if (ht.__renderTarget = w, !ct.__hasExternalTextures) {
      const wt = Math.max(1, w.width >> nt), At = Math.max(1, w.height >> nt);
      ut === i.TEXTURE_3D || ut === i.TEXTURE_2D_ARRAY ? e.texImage3D(ut, nt, yt, wt, At, w.depth, 0, at, j, null) : e.texImage2D(ut, nt, yt, wt, At, 0, at, j, null);
    }
    e.bindFramebuffer(i.FRAMEBUFFER, I), St(w) ? o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER, tt, ut, ht.__webglTexture, 0, zt(w)) : (ut === i.TEXTURE_2D || ut >= i.TEXTURE_CUBE_MAP_POSITIVE_X && ut <= i.TEXTURE_CUBE_MAP_NEGATIVE_Z) && i.framebufferTexture2D(i.FRAMEBUFFER, tt, ut, ht.__webglTexture, nt), e.bindFramebuffer(i.FRAMEBUFFER, null);
  }
  function Nt(I, w, Y) {
    if (i.bindRenderbuffer(i.RENDERBUFFER, I), w.depthBuffer) {
      const tt = w.depthTexture, ut = tt && tt.isDepthTexture ? tt.type : null, nt = E(w.stencilBuffer, ut), at = w.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT, j = zt(w);
      St(w) ? o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER, j, nt, w.width, w.height) : Y ? i.renderbufferStorageMultisample(i.RENDERBUFFER, j, nt, w.width, w.height) : i.renderbufferStorage(i.RENDERBUFFER, nt, w.width, w.height), i.framebufferRenderbuffer(i.FRAMEBUFFER, at, i.RENDERBUFFER, I);
    } else {
      const tt = w.textures;
      for (let ut = 0; ut < tt.length; ut++) {
        const nt = tt[ut], at = s.convert(nt.format, nt.colorSpace), j = s.convert(nt.type), yt = T(nt.internalFormat, at, j, nt.colorSpace), ct = zt(w);
        Y && St(w) === !1 ? i.renderbufferStorageMultisample(i.RENDERBUFFER, ct, yt, w.width, w.height) : St(w) ? o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER, ct, yt, w.width, w.height) : i.renderbufferStorage(i.RENDERBUFFER, yt, w.width, w.height);
      }
    }
    i.bindRenderbuffer(i.RENDERBUFFER, null);
  }
  function it(I, w) {
    if (w && w.isWebGLCubeRenderTarget) throw new Error("Depth Texture with cube render targets is not supported");
    if (e.bindFramebuffer(i.FRAMEBUFFER, I), !(w.depthTexture && w.depthTexture.isDepthTexture))
      throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");
    const tt = n.get(w.depthTexture);
    tt.__renderTarget = w, (!tt.__webglTexture || w.depthTexture.image.width !== w.width || w.depthTexture.image.height !== w.height) && (w.depthTexture.image.width = w.width, w.depthTexture.image.height = w.height, w.depthTexture.needsUpdate = !0), N(w.depthTexture, 0);
    const ut = tt.__webglTexture, nt = zt(w);
    if (w.depthTexture.format === Wr)
      St(w) ? o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER, i.DEPTH_ATTACHMENT, i.TEXTURE_2D, ut, 0, nt) : i.framebufferTexture2D(i.FRAMEBUFFER, i.DEPTH_ATTACHMENT, i.TEXTURE_2D, ut, 0);
    else if (w.depthTexture.format === Xr)
      St(w) ? o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER, i.DEPTH_STENCIL_ATTACHMENT, i.TEXTURE_2D, ut, 0, nt) : i.framebufferTexture2D(i.FRAMEBUFFER, i.DEPTH_STENCIL_ATTACHMENT, i.TEXTURE_2D, ut, 0);
    else
      throw new Error("Unknown depthTexture format");
  }
  function _t(I) {
    const w = n.get(I), Y = I.isWebGLCubeRenderTarget === !0;
    if (w.__boundDepthTexture !== I.depthTexture) {
      const tt = I.depthTexture;
      if (w.__depthDisposeCallback && w.__depthDisposeCallback(), tt) {
        const ut = () => {
          delete w.__boundDepthTexture, delete w.__depthDisposeCallback, tt.removeEventListener("dispose", ut);
        };
        tt.addEventListener("dispose", ut), w.__depthDisposeCallback = ut;
      }
      w.__boundDepthTexture = tt;
    }
    if (I.depthTexture && !w.__autoAllocateDepthBuffer) {
      if (Y) throw new Error("target.depthTexture not supported in Cube render targets");
      const tt = I.texture.mipmaps;
      tt && tt.length > 0 ? it(w.__webglFramebuffer[0], I) : it(w.__webglFramebuffer, I);
    } else if (Y) {
      w.__webglDepthbuffer = [];
      for (let tt = 0; tt < 6; tt++)
        if (e.bindFramebuffer(i.FRAMEBUFFER, w.__webglFramebuffer[tt]), w.__webglDepthbuffer[tt] === void 0)
          w.__webglDepthbuffer[tt] = i.createRenderbuffer(), Nt(w.__webglDepthbuffer[tt], I, !1);
        else {
          const ut = I.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT, nt = w.__webglDepthbuffer[tt];
          i.bindRenderbuffer(i.RENDERBUFFER, nt), i.framebufferRenderbuffer(i.FRAMEBUFFER, ut, i.RENDERBUFFER, nt);
        }
    } else {
      const tt = I.texture.mipmaps;
      if (tt && tt.length > 0 ? e.bindFramebuffer(i.FRAMEBUFFER, w.__webglFramebuffer[0]) : e.bindFramebuffer(i.FRAMEBUFFER, w.__webglFramebuffer), w.__webglDepthbuffer === void 0)
        w.__webglDepthbuffer = i.createRenderbuffer(), Nt(w.__webglDepthbuffer, I, !1);
      else {
        const ut = I.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT, nt = w.__webglDepthbuffer;
        i.bindRenderbuffer(i.RENDERBUFFER, nt), i.framebufferRenderbuffer(i.FRAMEBUFFER, ut, i.RENDERBUFFER, nt);
      }
    }
    e.bindFramebuffer(i.FRAMEBUFFER, null);
  }
  function vt(I, w, Y) {
    const tt = n.get(I);
    w !== void 0 && gt(tt.__webglFramebuffer, I, I.texture, i.COLOR_ATTACHMENT0, i.TEXTURE_2D, 0), Y !== void 0 && _t(I);
  }
  function L(I) {
    const w = I.texture, Y = n.get(I), tt = n.get(w);
    I.addEventListener("dispose", x);
    const ut = I.textures, nt = I.isWebGLCubeRenderTarget === !0, at = ut.length > 1;
    if (at || (tt.__webglTexture === void 0 && (tt.__webglTexture = i.createTexture()), tt.__version = w.version, a.memory.textures++), nt) {
      Y.__webglFramebuffer = [];
      for (let j = 0; j < 6; j++)
        if (w.mipmaps && w.mipmaps.length > 0) {
          Y.__webglFramebuffer[j] = [];
          for (let yt = 0; yt < w.mipmaps.length; yt++)
            Y.__webglFramebuffer[j][yt] = i.createFramebuffer();
        } else
          Y.__webglFramebuffer[j] = i.createFramebuffer();
    } else {
      if (w.mipmaps && w.mipmaps.length > 0) {
        Y.__webglFramebuffer = [];
        for (let j = 0; j < w.mipmaps.length; j++)
          Y.__webglFramebuffer[j] = i.createFramebuffer();
      } else
        Y.__webglFramebuffer = i.createFramebuffer();
      if (at)
        for (let j = 0, yt = ut.length; j < yt; j++) {
          const ct = n.get(ut[j]);
          ct.__webglTexture === void 0 && (ct.__webglTexture = i.createTexture(), a.memory.textures++);
        }
      if (I.samples > 0 && St(I) === !1) {
        Y.__webglMultisampledFramebuffer = i.createFramebuffer(), Y.__webglColorRenderbuffer = [], e.bindFramebuffer(i.FRAMEBUFFER, Y.__webglMultisampledFramebuffer);
        for (let j = 0; j < ut.length; j++) {
          const yt = ut[j];
          Y.__webglColorRenderbuffer[j] = i.createRenderbuffer(), i.bindRenderbuffer(i.RENDERBUFFER, Y.__webglColorRenderbuffer[j]);
          const ct = s.convert(yt.format, yt.colorSpace), ht = s.convert(yt.type), wt = T(yt.internalFormat, ct, ht, yt.colorSpace, I.isXRRenderTarget === !0), At = zt(I);
          i.renderbufferStorageMultisample(i.RENDERBUFFER, At, wt, I.width, I.height), i.framebufferRenderbuffer(i.FRAMEBUFFER, i.COLOR_ATTACHMENT0 + j, i.RENDERBUFFER, Y.__webglColorRenderbuffer[j]);
        }
        i.bindRenderbuffer(i.RENDERBUFFER, null), I.depthBuffer && (Y.__webglDepthRenderbuffer = i.createRenderbuffer(), Nt(Y.__webglDepthRenderbuffer, I, !0)), e.bindFramebuffer(i.FRAMEBUFFER, null);
      }
    }
    if (nt) {
      e.bindTexture(i.TEXTURE_CUBE_MAP, tt.__webglTexture), X(i.TEXTURE_CUBE_MAP, w);
      for (let j = 0; j < 6; j++)
        if (w.mipmaps && w.mipmaps.length > 0)
          for (let yt = 0; yt < w.mipmaps.length; yt++)
            gt(Y.__webglFramebuffer[j][yt], I, w, i.COLOR_ATTACHMENT0, i.TEXTURE_CUBE_MAP_POSITIVE_X + j, yt);
        else
          gt(Y.__webglFramebuffer[j], I, w, i.COLOR_ATTACHMENT0, i.TEXTURE_CUBE_MAP_POSITIVE_X + j, 0);
      g(w) && m(i.TEXTURE_CUBE_MAP), e.unbindTexture();
    } else if (at) {
      for (let j = 0, yt = ut.length; j < yt; j++) {
        const ct = ut[j], ht = n.get(ct);
        let wt = i.TEXTURE_2D;
        (I.isWebGL3DRenderTarget || I.isWebGLArrayRenderTarget) && (wt = I.isWebGL3DRenderTarget ? i.TEXTURE_3D : i.TEXTURE_2D_ARRAY), e.bindTexture(wt, ht.__webglTexture), X(wt, ct), gt(Y.__webglFramebuffer, I, ct, i.COLOR_ATTACHMENT0 + j, wt, 0), g(ct) && m(wt);
      }
      e.unbindTexture();
    } else {
      let j = i.TEXTURE_2D;
      if ((I.isWebGL3DRenderTarget || I.isWebGLArrayRenderTarget) && (j = I.isWebGL3DRenderTarget ? i.TEXTURE_3D : i.TEXTURE_2D_ARRAY), e.bindTexture(j, tt.__webglTexture), X(j, w), w.mipmaps && w.mipmaps.length > 0)
        for (let yt = 0; yt < w.mipmaps.length; yt++)
          gt(Y.__webglFramebuffer[yt], I, w, i.COLOR_ATTACHMENT0, j, yt);
      else
        gt(Y.__webglFramebuffer, I, w, i.COLOR_ATTACHMENT0, j, 0);
      g(w) && m(j), e.unbindTexture();
    }
    I.depthBuffer && _t(I);
  }
  function It(I) {
    const w = I.textures;
    for (let Y = 0, tt = w.length; Y < tt; Y++) {
      const ut = w[Y];
      if (g(ut)) {
        const nt = b(I), at = n.get(ut).__webglTexture;
        e.bindTexture(nt, at), m(nt), e.unbindTexture();
      }
    }
  }
  const lt = [], ft = [];
  function ot(I) {
    if (I.samples > 0) {
      if (St(I) === !1) {
        const w = I.textures, Y = I.width, tt = I.height;
        let ut = i.COLOR_BUFFER_BIT;
        const nt = I.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT, at = n.get(I), j = w.length > 1;
        if (j)
          for (let ct = 0; ct < w.length; ct++)
            e.bindFramebuffer(i.FRAMEBUFFER, at.__webglMultisampledFramebuffer), i.framebufferRenderbuffer(i.FRAMEBUFFER, i.COLOR_ATTACHMENT0 + ct, i.RENDERBUFFER, null), e.bindFramebuffer(i.FRAMEBUFFER, at.__webglFramebuffer), i.framebufferTexture2D(i.DRAW_FRAMEBUFFER, i.COLOR_ATTACHMENT0 + ct, i.TEXTURE_2D, null, 0);
        e.bindFramebuffer(i.READ_FRAMEBUFFER, at.__webglMultisampledFramebuffer);
        const yt = I.texture.mipmaps;
        yt && yt.length > 0 ? e.bindFramebuffer(i.DRAW_FRAMEBUFFER, at.__webglFramebuffer[0]) : e.bindFramebuffer(i.DRAW_FRAMEBUFFER, at.__webglFramebuffer);
        for (let ct = 0; ct < w.length; ct++) {
          if (I.resolveDepthBuffer && (I.depthBuffer && (ut |= i.DEPTH_BUFFER_BIT), I.stencilBuffer && I.resolveStencilBuffer && (ut |= i.STENCIL_BUFFER_BIT)), j) {
            i.framebufferRenderbuffer(i.READ_FRAMEBUFFER, i.COLOR_ATTACHMENT0, i.RENDERBUFFER, at.__webglColorRenderbuffer[ct]);
            const ht = n.get(w[ct]).__webglTexture;
            i.framebufferTexture2D(i.DRAW_FRAMEBUFFER, i.COLOR_ATTACHMENT0, i.TEXTURE_2D, ht, 0);
          }
          i.blitFramebuffer(0, 0, Y, tt, 0, 0, Y, tt, ut, i.NEAREST), c === !0 && (lt.length = 0, ft.length = 0, lt.push(i.COLOR_ATTACHMENT0 + ct), I.depthBuffer && I.resolveDepthBuffer === !1 && (lt.push(nt), ft.push(nt), i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER, ft)), i.invalidateFramebuffer(i.READ_FRAMEBUFFER, lt));
        }
        if (e.bindFramebuffer(i.READ_FRAMEBUFFER, null), e.bindFramebuffer(i.DRAW_FRAMEBUFFER, null), j)
          for (let ct = 0; ct < w.length; ct++) {
            e.bindFramebuffer(i.FRAMEBUFFER, at.__webglMultisampledFramebuffer), i.framebufferRenderbuffer(i.FRAMEBUFFER, i.COLOR_ATTACHMENT0 + ct, i.RENDERBUFFER, at.__webglColorRenderbuffer[ct]);
            const ht = n.get(w[ct]).__webglTexture;
            e.bindFramebuffer(i.FRAMEBUFFER, at.__webglFramebuffer), i.framebufferTexture2D(i.DRAW_FRAMEBUFFER, i.COLOR_ATTACHMENT0 + ct, i.TEXTURE_2D, ht, 0);
          }
        e.bindFramebuffer(i.DRAW_FRAMEBUFFER, at.__webglMultisampledFramebuffer);
      } else if (I.depthBuffer && I.resolveDepthBuffer === !1 && c) {
        const w = I.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT;
        i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER, [w]);
      }
    }
  }
  function zt(I) {
    return Math.min(r.maxSamples, I.samples);
  }
  function St(I) {
    const w = n.get(I);
    return I.samples > 0 && t.has("WEBGL_multisampled_render_to_texture") === !0 && w.__useRenderToTexture !== !1;
  }
  function Ht(I) {
    const w = a.render.frame;
    u.get(I) !== w && (u.set(I, w), I.update());
  }
  function ne(I, w) {
    const Y = I.colorSpace, tt = I.format, ut = I.type;
    return I.isCompressedTexture === !0 || I.isVideoTexture === !0 || Y !== fr && Y !== ei && (se.getTransfer(Y) === le ? (tt !== _n || ut !== Gn) && console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.") : console.error("THREE.WebGLTextures: Unsupported texture color space:", Y)), w;
  }
  function ie(I) {
    return typeof HTMLImageElement < "u" && I instanceof HTMLImageElement ? (l.width = I.naturalWidth || I.width, l.height = I.naturalHeight || I.height) : typeof VideoFrame < "u" && I instanceof VideoFrame ? (l.width = I.displayWidth, l.height = I.displayHeight) : (l.width = I.width, l.height = I.height), l;
  }
  this.allocateTextureUnit = O, this.resetTextureUnits = P, this.setTexture2D = N, this.setTexture2DArray = F, this.setTexture3D = $, this.setTextureCube = U, this.rebindTextures = vt, this.setupRenderTarget = L, this.updateRenderTargetMipmap = It, this.updateMultisampleRenderTarget = ot, this.setupDepthRenderbuffer = _t, this.setupFrameBufferTexture = gt, this.useMultisampledRTT = St;
}
function Pm(i, t) {
  function e(n, r = ei) {
    let s;
    const a = se.getTransfer(r);
    if (n === Gn) return i.UNSIGNED_BYTE;
    if (n === No) return i.UNSIGNED_SHORT_4_4_4_4;
    if (n === Fo) return i.UNSIGNED_SHORT_5_5_5_1;
    if (n === dl) return i.UNSIGNED_INT_5_9_9_9_REV;
    if (n === pl) return i.UNSIGNED_INT_10F_11F_11F_REV;
    if (n === hl) return i.BYTE;
    if (n === fl) return i.SHORT;
    if (n === Gr) return i.UNSIGNED_SHORT;
    if (n === Uo) return i.INT;
    if (n === Li) return i.UNSIGNED_INT;
    if (n === bn) return i.FLOAT;
    if (n === jr) return i.HALF_FLOAT;
    if (n === ml) return i.ALPHA;
    if (n === gl) return i.RGB;
    if (n === _n) return i.RGBA;
    if (n === Wr) return i.DEPTH_COMPONENT;
    if (n === Xr) return i.DEPTH_STENCIL;
    if (n === Oo) return i.RED;
    if (n === Bo) return i.RED_INTEGER;
    if (n === _l) return i.RG;
    if (n === zo) return i.RG_INTEGER;
    if (n === ko) return i.RGBA_INTEGER;
    if (n === Ps || n === Ls || n === Ds || n === Is)
      if (a === le)
        if (s = t.get("WEBGL_compressed_texture_s3tc_srgb"), s !== null) {
          if (n === Ps) return s.COMPRESSED_SRGB_S3TC_DXT1_EXT;
          if (n === Ls) return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;
          if (n === Ds) return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;
          if (n === Is) return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT;
        } else
          return null;
      else if (s = t.get("WEBGL_compressed_texture_s3tc"), s !== null) {
        if (n === Ps) return s.COMPRESSED_RGB_S3TC_DXT1_EXT;
        if (n === Ls) return s.COMPRESSED_RGBA_S3TC_DXT1_EXT;
        if (n === Ds) return s.COMPRESSED_RGBA_S3TC_DXT3_EXT;
        if (n === Is) return s.COMPRESSED_RGBA_S3TC_DXT5_EXT;
      } else
        return null;
    if (n === Za || n === Ja || n === Qa || n === ja)
      if (s = t.get("WEBGL_compressed_texture_pvrtc"), s !== null) {
        if (n === Za) return s.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;
        if (n === Ja) return s.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;
        if (n === Qa) return s.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;
        if (n === ja) return s.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG;
      } else
        return null;
    if (n === to || n === eo || n === no)
      if (s = t.get("WEBGL_compressed_texture_etc"), s !== null) {
        if (n === to || n === eo) return a === le ? s.COMPRESSED_SRGB8_ETC2 : s.COMPRESSED_RGB8_ETC2;
        if (n === no) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC : s.COMPRESSED_RGBA8_ETC2_EAC;
      } else
        return null;
    if (n === io || n === ro || n === so || n === ao || n === oo || n === co || n === lo || n === uo || n === ho || n === fo || n === po || n === mo || n === go || n === _o)
      if (s = t.get("WEBGL_compressed_texture_astc"), s !== null) {
        if (n === io) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR : s.COMPRESSED_RGBA_ASTC_4x4_KHR;
        if (n === ro) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR : s.COMPRESSED_RGBA_ASTC_5x4_KHR;
        if (n === so) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR : s.COMPRESSED_RGBA_ASTC_5x5_KHR;
        if (n === ao) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR : s.COMPRESSED_RGBA_ASTC_6x5_KHR;
        if (n === oo) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR : s.COMPRESSED_RGBA_ASTC_6x6_KHR;
        if (n === co) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR : s.COMPRESSED_RGBA_ASTC_8x5_KHR;
        if (n === lo) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR : s.COMPRESSED_RGBA_ASTC_8x6_KHR;
        if (n === uo) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR : s.COMPRESSED_RGBA_ASTC_8x8_KHR;
        if (n === ho) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR : s.COMPRESSED_RGBA_ASTC_10x5_KHR;
        if (n === fo) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR : s.COMPRESSED_RGBA_ASTC_10x6_KHR;
        if (n === po) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR : s.COMPRESSED_RGBA_ASTC_10x8_KHR;
        if (n === mo) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR : s.COMPRESSED_RGBA_ASTC_10x10_KHR;
        if (n === go) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR : s.COMPRESSED_RGBA_ASTC_12x10_KHR;
        if (n === _o) return a === le ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR : s.COMPRESSED_RGBA_ASTC_12x12_KHR;
      } else
        return null;
    if (n === vo || n === xo || n === Mo)
      if (s = t.get("EXT_texture_compression_bptc"), s !== null) {
        if (n === vo) return a === le ? s.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : s.COMPRESSED_RGBA_BPTC_UNORM_EXT;
        if (n === xo) return s.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;
        if (n === Mo) return s.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT;
      } else
        return null;
    if (n === yo || n === So || n === Eo || n === bo)
      if (s = t.get("EXT_texture_compression_rgtc"), s !== null) {
        if (n === yo) return s.COMPRESSED_RED_RGTC1_EXT;
        if (n === So) return s.COMPRESSED_SIGNED_RED_RGTC1_EXT;
        if (n === Eo) return s.COMPRESSED_RED_GREEN_RGTC2_EXT;
        if (n === bo) return s.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT;
      } else
        return null;
    return n === Vr ? i.UNSIGNED_INT_24_8 : i[n] !== void 0 ? i[n] : null;
  }
  return { convert: e };
}
const Lm = `
void main() {

	gl_Position = vec4( position, 1.0 );

}`, Dm = `
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;
class Im {
  /**
   * Constructs a new depth sensing module.
   */
  constructor() {
    this.texture = null, this.mesh = null, this.depthNear = 0, this.depthFar = 0;
  }
  /**
   * Inits the depth sensing module
   *
   * @param {XRWebGLDepthInformation} depthData - The XR depth data.
   * @param {XRRenderState} renderState - The XR render state.
   */
  init(t, e) {
    if (this.texture === null) {
      const n = new Ll(t.texture);
      (t.depthNear !== e.depthNear || t.depthFar !== e.depthFar) && (this.depthNear = t.depthNear, this.depthFar = t.depthFar), this.texture = n;
    }
  }
  /**
   * Returns a plane mesh that visualizes the depth texture.
   *
   * @param {ArrayCamera} cameraXR - The XR camera.
   * @return {?Mesh} The plane mesh.
   */
  getMesh(t) {
    if (this.texture !== null && this.mesh === null) {
      const e = t.cameras[0].viewport, n = new sn({
        vertexShader: Lm,
        fragmentShader: Dm,
        uniforms: {
          depthColor: { value: this.texture },
          depthWidth: { value: e.z },
          depthHeight: { value: e.w }
        }
      });
      this.mesh = new Se(new Oi(20, 20), n);
    }
    return this.mesh;
  }
  /**
   * Resets the module
   */
  reset() {
    this.texture = null, this.mesh = null;
  }
  /**
   * Returns a texture representing the depth of the user's environment.
   *
   * @return {?ExternalTexture} The depth texture.
   */
  getDepthTexture() {
    return this.texture;
  }
}
class Um extends xr {
  /**
   * Constructs a new WebGL renderer.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   * @param {WebGL2RenderingContext} gl - The rendering context.
   */
  constructor(t, e) {
    super();
    const n = this;
    let r = null, s = 1, a = null, o = "local-floor", c = 1, l = null, u = null, f = null, d = null, p = null, _ = null;
    const y = typeof XRWebGLBinding < "u", g = new Im(), m = {}, b = e.getContextAttributes();
    let T = null, E = null;
    const h = [], v = [], x = new qt();
    let A = null;
    const M = new en();
    M.viewport = new xe();
    const S = new en();
    S.viewport = new xe();
    const R = [M, S], P = new tf();
    let O = null, D = null;
    this.cameraAutoUpdate = !0, this.enabled = !1, this.isPresenting = !1, this.getController = function(J) {
      let et = h[J];
      return et === void 0 && (et = new Ea(), h[J] = et), et.getTargetRaySpace();
    }, this.getControllerGrip = function(J) {
      let et = h[J];
      return et === void 0 && (et = new Ea(), h[J] = et), et.getGripSpace();
    }, this.getHand = function(J) {
      let et = h[J];
      return et === void 0 && (et = new Ea(), h[J] = et), et.getHandSpace();
    };
    function N(J) {
      const et = v.indexOf(J.inputSource);
      if (et === -1)
        return;
      const gt = h[et];
      gt !== void 0 && (gt.update(J.inputSource, J.frame, l || a), gt.dispatchEvent({ type: J.type, data: J.inputSource }));
    }
    function F() {
      r.removeEventListener("select", N), r.removeEventListener("selectstart", N), r.removeEventListener("selectend", N), r.removeEventListener("squeeze", N), r.removeEventListener("squeezestart", N), r.removeEventListener("squeezeend", N), r.removeEventListener("end", F), r.removeEventListener("inputsourceschange", $);
      for (let J = 0; J < h.length; J++) {
        const et = v[J];
        et !== null && (v[J] = null, h[J].disconnect(et));
      }
      O = null, D = null, g.reset();
      for (const J in m)
        delete m[J];
      t.setRenderTarget(T), p = null, d = null, f = null, r = null, E = null, Et.stop(), n.isPresenting = !1, t.setPixelRatio(A), t.setSize(x.width, x.height, !1), n.dispatchEvent({ type: "sessionend" });
    }
    this.setFramebufferScaleFactor = function(J) {
      s = J, n.isPresenting === !0 && console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.");
    }, this.setReferenceSpaceType = function(J) {
      o = J, n.isPresenting === !0 && console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.");
    }, this.getReferenceSpace = function() {
      return l || a;
    }, this.setReferenceSpace = function(J) {
      l = J;
    }, this.getBaseLayer = function() {
      return d !== null ? d : p;
    }, this.getBinding = function() {
      return f === null && y && (f = new XRWebGLBinding(r, e)), f;
    }, this.getFrame = function() {
      return _;
    }, this.getSession = function() {
      return r;
    }, this.setSession = async function(J) {
      if (r = J, r !== null) {
        if (T = t.getRenderTarget(), r.addEventListener("select", N), r.addEventListener("selectstart", N), r.addEventListener("selectend", N), r.addEventListener("squeeze", N), r.addEventListener("squeezestart", N), r.addEventListener("squeezeend", N), r.addEventListener("end", F), r.addEventListener("inputsourceschange", $), b.xrCompatible !== !0 && await e.makeXRCompatible(), A = t.getPixelRatio(), t.getSize(x), y && "createProjectionLayer" in XRWebGLBinding.prototype) {
          let gt = null, Nt = null, it = null;
          b.depth && (it = b.stencil ? e.DEPTH24_STENCIL8 : e.DEPTH_COMPONENT24, gt = b.stencil ? Xr : Wr, Nt = b.stencil ? Vr : Li);
          const _t = {
            colorFormat: e.RGBA8,
            depthFormat: it,
            scaleFactor: s
          };
          f = this.getBinding(), d = f.createProjectionLayer(_t), r.updateRenderState({ layers: [d] }), t.setPixelRatio(1), t.setSize(d.textureWidth, d.textureHeight, !1), E = new Di(
            d.textureWidth,
            d.textureHeight,
            {
              format: _n,
              type: Gn,
              depthTexture: new Pl(d.textureWidth, d.textureHeight, Nt, void 0, void 0, void 0, void 0, void 0, void 0, gt),
              stencilBuffer: b.stencil,
              colorSpace: t.outputColorSpace,
              samples: b.antialias ? 4 : 0,
              resolveDepthBuffer: d.ignoreDepthValues === !1,
              resolveStencilBuffer: d.ignoreDepthValues === !1
            }
          );
        } else {
          const gt = {
            antialias: b.antialias,
            alpha: !0,
            depth: b.depth,
            stencil: b.stencil,
            framebufferScaleFactor: s
          };
          p = new XRWebGLLayer(r, e, gt), r.updateRenderState({ baseLayer: p }), t.setPixelRatio(1), t.setSize(p.framebufferWidth, p.framebufferHeight, !1), E = new Di(
            p.framebufferWidth,
            p.framebufferHeight,
            {
              format: _n,
              type: Gn,
              colorSpace: t.outputColorSpace,
              stencilBuffer: b.stencil,
              resolveDepthBuffer: p.ignoreDepthValues === !1,
              resolveStencilBuffer: p.ignoreDepthValues === !1
            }
          );
        }
        E.isXRRenderTarget = !0, this.setFoveation(c), l = null, a = await r.requestReferenceSpace(o), Et.setContext(r), Et.start(), n.isPresenting = !0, n.dispatchEvent({ type: "sessionstart" });
      }
    }, this.getEnvironmentBlendMode = function() {
      if (r !== null)
        return r.environmentBlendMode;
    }, this.getDepthTexture = function() {
      return g.getDepthTexture();
    };
    function $(J) {
      for (let et = 0; et < J.removed.length; et++) {
        const gt = J.removed[et], Nt = v.indexOf(gt);
        Nt >= 0 && (v[Nt] = null, h[Nt].disconnect(gt));
      }
      for (let et = 0; et < J.added.length; et++) {
        const gt = J.added[et];
        let Nt = v.indexOf(gt);
        if (Nt === -1) {
          for (let _t = 0; _t < h.length; _t++)
            if (_t >= v.length) {
              v.push(gt), Nt = _t;
              break;
            } else if (v[_t] === null) {
              v[_t] = gt, Nt = _t;
              break;
            }
          if (Nt === -1) break;
        }
        const it = h[Nt];
        it && it.connect(gt);
      }
    }
    const U = new W(), z = new W();
    function G(J, et, gt) {
      U.setFromMatrixPosition(et.matrixWorld), z.setFromMatrixPosition(gt.matrixWorld);
      const Nt = U.distanceTo(z), it = et.projectionMatrix.elements, _t = gt.projectionMatrix.elements, vt = it[14] / (it[10] - 1), L = it[14] / (it[10] + 1), It = (it[9] + 1) / it[5], lt = (it[9] - 1) / it[5], ft = (it[8] - 1) / it[0], ot = (_t[8] + 1) / _t[0], zt = vt * ft, St = vt * ot, Ht = Nt / (-ft + ot), ne = Ht * -ft;
      if (et.matrixWorld.decompose(J.position, J.quaternion, J.scale), J.translateX(ne), J.translateZ(Ht), J.matrixWorld.compose(J.position, J.quaternion, J.scale), J.matrixWorldInverse.copy(J.matrixWorld).invert(), it[10] === -1)
        J.projectionMatrix.copy(et.projectionMatrix), J.projectionMatrixInverse.copy(et.projectionMatrixInverse);
      else {
        const ie = vt + Ht, I = L + Ht, w = zt - ne, Y = St + (Nt - ne), tt = It * L / I * ie, ut = lt * L / I * ie;
        J.projectionMatrix.makePerspective(w, Y, tt, ut, ie, I), J.projectionMatrixInverse.copy(J.projectionMatrix).invert();
      }
    }
    function B(J, et) {
      et === null ? J.matrixWorld.copy(J.matrix) : J.matrixWorld.multiplyMatrices(et.matrixWorld, J.matrix), J.matrixWorldInverse.copy(J.matrixWorld).invert();
    }
    this.updateCamera = function(J) {
      if (r === null) return;
      let et = J.near, gt = J.far;
      g.texture !== null && (g.depthNear > 0 && (et = g.depthNear), g.depthFar > 0 && (gt = g.depthFar)), P.near = S.near = M.near = et, P.far = S.far = M.far = gt, (O !== P.near || D !== P.far) && (r.updateRenderState({
        depthNear: P.near,
        depthFar: P.far
      }), O = P.near, D = P.far), P.layers.mask = J.layers.mask | 6, M.layers.mask = P.layers.mask & 3, S.layers.mask = P.layers.mask & 5;
      const Nt = J.parent, it = P.cameras;
      B(P, Nt);
      for (let _t = 0; _t < it.length; _t++)
        B(it[_t], Nt);
      it.length === 2 ? G(P, M, S) : P.projectionMatrix.copy(M.projectionMatrix), X(J, P, Nt);
    };
    function X(J, et, gt) {
      gt === null ? J.matrix.copy(et.matrixWorld) : (J.matrix.copy(gt.matrixWorld), J.matrix.invert(), J.matrix.multiply(et.matrixWorld)), J.matrix.decompose(J.position, J.quaternion, J.scale), J.updateMatrixWorld(!0), J.projectionMatrix.copy(et.projectionMatrix), J.projectionMatrixInverse.copy(et.projectionMatrixInverse), J.isPerspectiveCamera && (J.fov = To * 2 * Math.atan(1 / J.projectionMatrix.elements[5]), J.zoom = 1);
    }
    this.getCamera = function() {
      return P;
    }, this.getFoveation = function() {
      if (!(d === null && p === null))
        return c;
    }, this.setFoveation = function(J) {
      c = J, d !== null && (d.fixedFoveation = J), p !== null && p.fixedFoveation !== void 0 && (p.fixedFoveation = J);
    }, this.hasDepthSensing = function() {
      return g.texture !== null;
    }, this.getDepthSensingMesh = function() {
      return g.getMesh(P);
    }, this.getCameraTexture = function(J) {
      return m[J];
    };
    let q = null;
    function xt(J, et) {
      if (u = et.getViewerPose(l || a), _ = et, u !== null) {
        const gt = u.views;
        p !== null && (t.setRenderTargetFramebuffer(E, p.framebuffer), t.setRenderTarget(E));
        let Nt = !1;
        gt.length !== P.cameras.length && (P.cameras.length = 0, Nt = !0);
        for (let L = 0; L < gt.length; L++) {
          const It = gt[L];
          let lt = null;
          if (p !== null)
            lt = p.getViewport(It);
          else {
            const ot = f.getViewSubImage(d, It);
            lt = ot.viewport, L === 0 && (t.setRenderTargetTextures(
              E,
              ot.colorTexture,
              ot.depthStencilTexture
            ), t.setRenderTarget(E));
          }
          let ft = R[L];
          ft === void 0 && (ft = new en(), ft.layers.enable(L), ft.viewport = new xe(), R[L] = ft), ft.matrix.fromArray(It.transform.matrix), ft.matrix.decompose(ft.position, ft.quaternion, ft.scale), ft.projectionMatrix.fromArray(It.projectionMatrix), ft.projectionMatrixInverse.copy(ft.projectionMatrix).invert(), ft.viewport.set(lt.x, lt.y, lt.width, lt.height), L === 0 && (P.matrix.copy(ft.matrix), P.matrix.decompose(P.position, P.quaternion, P.scale)), Nt === !0 && P.cameras.push(ft);
        }
        const it = r.enabledFeatures;
        if (it && it.includes("depth-sensing") && r.depthUsage == "gpu-optimized" && y) {
          f = n.getBinding();
          const L = f.getDepthInformation(gt[0]);
          L && L.isValid && L.texture && g.init(L, r.renderState);
        }
        if (it && it.includes("camera-access") && y) {
          t.state.unbindTexture(), f = n.getBinding();
          for (let L = 0; L < gt.length; L++) {
            const It = gt[L].camera;
            if (It) {
              let lt = m[It];
              lt || (lt = new Ll(), m[It] = lt);
              const ft = f.getCameraImage(It);
              lt.sourceTexture = ft;
            }
          }
        }
      }
      for (let gt = 0; gt < h.length; gt++) {
        const Nt = v[gt], it = h[gt];
        Nt !== null && it !== void 0 && it.update(Nt, et, l || a);
      }
      q && q(J, et), et.detectedPlanes && n.dispatchEvent({ type: "planesdetected", data: et }), _ = null;
    }
    const Et = new Ul();
    Et.setAnimationLoop(xt), this.setAnimationLoop = function(J) {
      q = J;
    }, this.dispose = function() {
    };
  }
}
const yi = /* @__PURE__ */ new Vn(), Nm = /* @__PURE__ */ new ge();
function Fm(i, t) {
  function e(g, m) {
    g.matrixAutoUpdate === !0 && g.updateMatrix(), m.value.copy(g.matrix);
  }
  function n(g, m) {
    m.color.getRGB(g.fogColor.value, Tl(i)), m.isFog ? (g.fogNear.value = m.near, g.fogFar.value = m.far) : m.isFogExp2 && (g.fogDensity.value = m.density);
  }
  function r(g, m, b, T, E) {
    m.isMeshBasicMaterial || m.isMeshLambertMaterial ? s(g, m) : m.isMeshToonMaterial ? (s(g, m), f(g, m)) : m.isMeshPhongMaterial ? (s(g, m), u(g, m)) : m.isMeshStandardMaterial ? (s(g, m), d(g, m), m.isMeshPhysicalMaterial && p(g, m, E)) : m.isMeshMatcapMaterial ? (s(g, m), _(g, m)) : m.isMeshDepthMaterial ? s(g, m) : m.isMeshDistanceMaterial ? (s(g, m), y(g, m)) : m.isMeshNormalMaterial ? s(g, m) : m.isLineBasicMaterial ? (a(g, m), m.isLineDashedMaterial && o(g, m)) : m.isPointsMaterial ? c(g, m, b, T) : m.isSpriteMaterial ? l(g, m) : m.isShadowMaterial ? (g.color.value.copy(m.color), g.opacity.value = m.opacity) : m.isShaderMaterial && (m.uniformsNeedUpdate = !1);
  }
  function s(g, m) {
    g.opacity.value = m.opacity, m.color && g.diffuse.value.copy(m.color), m.emissive && g.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity), m.map && (g.map.value = m.map, e(m.map, g.mapTransform)), m.alphaMap && (g.alphaMap.value = m.alphaMap, e(m.alphaMap, g.alphaMapTransform)), m.bumpMap && (g.bumpMap.value = m.bumpMap, e(m.bumpMap, g.bumpMapTransform), g.bumpScale.value = m.bumpScale, m.side === Ve && (g.bumpScale.value *= -1)), m.normalMap && (g.normalMap.value = m.normalMap, e(m.normalMap, g.normalMapTransform), g.normalScale.value.copy(m.normalScale), m.side === Ve && g.normalScale.value.negate()), m.displacementMap && (g.displacementMap.value = m.displacementMap, e(m.displacementMap, g.displacementMapTransform), g.displacementScale.value = m.displacementScale, g.displacementBias.value = m.displacementBias), m.emissiveMap && (g.emissiveMap.value = m.emissiveMap, e(m.emissiveMap, g.emissiveMapTransform)), m.specularMap && (g.specularMap.value = m.specularMap, e(m.specularMap, g.specularMapTransform)), m.alphaTest > 0 && (g.alphaTest.value = m.alphaTest);
    const b = t.get(m), T = b.envMap, E = b.envMapRotation;
    T && (g.envMap.value = T, yi.copy(E), yi.x *= -1, yi.y *= -1, yi.z *= -1, T.isCubeTexture && T.isRenderTargetTexture === !1 && (yi.y *= -1, yi.z *= -1), g.envMapRotation.value.setFromMatrix4(Nm.makeRotationFromEuler(yi)), g.flipEnvMap.value = T.isCubeTexture && T.isRenderTargetTexture === !1 ? -1 : 1, g.reflectivity.value = m.reflectivity, g.ior.value = m.ior, g.refractionRatio.value = m.refractionRatio), m.lightMap && (g.lightMap.value = m.lightMap, g.lightMapIntensity.value = m.lightMapIntensity, e(m.lightMap, g.lightMapTransform)), m.aoMap && (g.aoMap.value = m.aoMap, g.aoMapIntensity.value = m.aoMapIntensity, e(m.aoMap, g.aoMapTransform));
  }
  function a(g, m) {
    g.diffuse.value.copy(m.color), g.opacity.value = m.opacity, m.map && (g.map.value = m.map, e(m.map, g.mapTransform));
  }
  function o(g, m) {
    g.dashSize.value = m.dashSize, g.totalSize.value = m.dashSize + m.gapSize, g.scale.value = m.scale;
  }
  function c(g, m, b, T) {
    g.diffuse.value.copy(m.color), g.opacity.value = m.opacity, g.size.value = m.size * b, g.scale.value = T * 0.5, m.map && (g.map.value = m.map, e(m.map, g.uvTransform)), m.alphaMap && (g.alphaMap.value = m.alphaMap, e(m.alphaMap, g.alphaMapTransform)), m.alphaTest > 0 && (g.alphaTest.value = m.alphaTest);
  }
  function l(g, m) {
    g.diffuse.value.copy(m.color), g.opacity.value = m.opacity, g.rotation.value = m.rotation, m.map && (g.map.value = m.map, e(m.map, g.mapTransform)), m.alphaMap && (g.alphaMap.value = m.alphaMap, e(m.alphaMap, g.alphaMapTransform)), m.alphaTest > 0 && (g.alphaTest.value = m.alphaTest);
  }
  function u(g, m) {
    g.specular.value.copy(m.specular), g.shininess.value = Math.max(m.shininess, 1e-4);
  }
  function f(g, m) {
    m.gradientMap && (g.gradientMap.value = m.gradientMap);
  }
  function d(g, m) {
    g.metalness.value = m.metalness, m.metalnessMap && (g.metalnessMap.value = m.metalnessMap, e(m.metalnessMap, g.metalnessMapTransform)), g.roughness.value = m.roughness, m.roughnessMap && (g.roughnessMap.value = m.roughnessMap, e(m.roughnessMap, g.roughnessMapTransform)), m.envMap && (g.envMapIntensity.value = m.envMapIntensity);
  }
  function p(g, m, b) {
    g.ior.value = m.ior, m.sheen > 0 && (g.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen), g.sheenRoughness.value = m.sheenRoughness, m.sheenColorMap && (g.sheenColorMap.value = m.sheenColorMap, e(m.sheenColorMap, g.sheenColorMapTransform)), m.sheenRoughnessMap && (g.sheenRoughnessMap.value = m.sheenRoughnessMap, e(m.sheenRoughnessMap, g.sheenRoughnessMapTransform))), m.clearcoat > 0 && (g.clearcoat.value = m.clearcoat, g.clearcoatRoughness.value = m.clearcoatRoughness, m.clearcoatMap && (g.clearcoatMap.value = m.clearcoatMap, e(m.clearcoatMap, g.clearcoatMapTransform)), m.clearcoatRoughnessMap && (g.clearcoatRoughnessMap.value = m.clearcoatRoughnessMap, e(m.clearcoatRoughnessMap, g.clearcoatRoughnessMapTransform)), m.clearcoatNormalMap && (g.clearcoatNormalMap.value = m.clearcoatNormalMap, e(m.clearcoatNormalMap, g.clearcoatNormalMapTransform), g.clearcoatNormalScale.value.copy(m.clearcoatNormalScale), m.side === Ve && g.clearcoatNormalScale.value.negate())), m.dispersion > 0 && (g.dispersion.value = m.dispersion), m.iridescence > 0 && (g.iridescence.value = m.iridescence, g.iridescenceIOR.value = m.iridescenceIOR, g.iridescenceThicknessMinimum.value = m.iridescenceThicknessRange[0], g.iridescenceThicknessMaximum.value = m.iridescenceThicknessRange[1], m.iridescenceMap && (g.iridescenceMap.value = m.iridescenceMap, e(m.iridescenceMap, g.iridescenceMapTransform)), m.iridescenceThicknessMap && (g.iridescenceThicknessMap.value = m.iridescenceThicknessMap, e(m.iridescenceThicknessMap, g.iridescenceThicknessMapTransform))), m.transmission > 0 && (g.transmission.value = m.transmission, g.transmissionSamplerMap.value = b.texture, g.transmissionSamplerSize.value.set(b.width, b.height), m.transmissionMap && (g.transmissionMap.value = m.transmissionMap, e(m.transmissionMap, g.transmissionMapTransform)), g.thickness.value = m.thickness, m.thicknessMap && (g.thicknessMap.value = m.thicknessMap, e(m.thicknessMap, g.thicknessMapTransform)), g.attenuationDistance.value = m.attenuationDistance, g.attenuationColor.value.copy(m.attenuationColor)), m.anisotropy > 0 && (g.anisotropyVector.value.set(m.anisotropy * Math.cos(m.anisotropyRotation), m.anisotropy * Math.sin(m.anisotropyRotation)), m.anisotropyMap && (g.anisotropyMap.value = m.anisotropyMap, e(m.anisotropyMap, g.anisotropyMapTransform))), g.specularIntensity.value = m.specularIntensity, g.specularColor.value.copy(m.specularColor), m.specularColorMap && (g.specularColorMap.value = m.specularColorMap, e(m.specularColorMap, g.specularColorMapTransform)), m.specularIntensityMap && (g.specularIntensityMap.value = m.specularIntensityMap, e(m.specularIntensityMap, g.specularIntensityMapTransform));
  }
  function _(g, m) {
    m.matcap && (g.matcap.value = m.matcap);
  }
  function y(g, m) {
    const b = t.get(m).light;
    g.referencePosition.value.setFromMatrixPosition(b.matrixWorld), g.nearDistance.value = b.shadow.camera.near, g.farDistance.value = b.shadow.camera.far;
  }
  return {
    refreshFogUniforms: n,
    refreshMaterialUniforms: r
  };
}
function Om(i, t, e, n) {
  let r = {}, s = {}, a = [];
  const o = i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);
  function c(b, T) {
    const E = T.program;
    n.uniformBlockBinding(b, E);
  }
  function l(b, T) {
    let E = r[b.id];
    E === void 0 && (_(b), E = u(b), r[b.id] = E, b.addEventListener("dispose", g));
    const h = T.program;
    n.updateUBOMapping(b, h);
    const v = t.render.frame;
    s[b.id] !== v && (d(b), s[b.id] = v);
  }
  function u(b) {
    const T = f();
    b.__bindingPointIndex = T;
    const E = i.createBuffer(), h = b.__size, v = b.usage;
    return i.bindBuffer(i.UNIFORM_BUFFER, E), i.bufferData(i.UNIFORM_BUFFER, h, v), i.bindBuffer(i.UNIFORM_BUFFER, null), i.bindBufferBase(i.UNIFORM_BUFFER, T, E), E;
  }
  function f() {
    for (let b = 0; b < o; b++)
      if (a.indexOf(b) === -1)
        return a.push(b), b;
    return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."), 0;
  }
  function d(b) {
    const T = r[b.id], E = b.uniforms, h = b.__cache;
    i.bindBuffer(i.UNIFORM_BUFFER, T);
    for (let v = 0, x = E.length; v < x; v++) {
      const A = Array.isArray(E[v]) ? E[v] : [E[v]];
      for (let M = 0, S = A.length; M < S; M++) {
        const R = A[M];
        if (p(R, v, M, h) === !0) {
          const P = R.__offset, O = Array.isArray(R.value) ? R.value : [R.value];
          let D = 0;
          for (let N = 0; N < O.length; N++) {
            const F = O[N], $ = y(F);
            typeof F == "number" || typeof F == "boolean" ? (R.__data[0] = F, i.bufferSubData(i.UNIFORM_BUFFER, P + D, R.__data)) : F.isMatrix3 ? (R.__data[0] = F.elements[0], R.__data[1] = F.elements[1], R.__data[2] = F.elements[2], R.__data[3] = 0, R.__data[4] = F.elements[3], R.__data[5] = F.elements[4], R.__data[6] = F.elements[5], R.__data[7] = 0, R.__data[8] = F.elements[6], R.__data[9] = F.elements[7], R.__data[10] = F.elements[8], R.__data[11] = 0) : (F.toArray(R.__data, D), D += $.storage / Float32Array.BYTES_PER_ELEMENT);
          }
          i.bufferSubData(i.UNIFORM_BUFFER, P, R.__data);
        }
      }
    }
    i.bindBuffer(i.UNIFORM_BUFFER, null);
  }
  function p(b, T, E, h) {
    const v = b.value, x = T + "_" + E;
    if (h[x] === void 0)
      return typeof v == "number" || typeof v == "boolean" ? h[x] = v : h[x] = v.clone(), !0;
    {
      const A = h[x];
      if (typeof v == "number" || typeof v == "boolean") {
        if (A !== v)
          return h[x] = v, !0;
      } else if (A.equals(v) === !1)
        return A.copy(v), !0;
    }
    return !1;
  }
  function _(b) {
    const T = b.uniforms;
    let E = 0;
    const h = 16;
    for (let x = 0, A = T.length; x < A; x++) {
      const M = Array.isArray(T[x]) ? T[x] : [T[x]];
      for (let S = 0, R = M.length; S < R; S++) {
        const P = M[S], O = Array.isArray(P.value) ? P.value : [P.value];
        for (let D = 0, N = O.length; D < N; D++) {
          const F = O[D], $ = y(F), U = E % h, z = U % $.boundary, G = U + z;
          E += z, G !== 0 && h - G < $.storage && (E += h - G), P.__data = new Float32Array($.storage / Float32Array.BYTES_PER_ELEMENT), P.__offset = E, E += $.storage;
        }
      }
    }
    const v = E % h;
    return v > 0 && (E += h - v), b.__size = E, b.__cache = {}, this;
  }
  function y(b) {
    const T = {
      boundary: 0,
      // bytes
      storage: 0
      // bytes
    };
    return typeof b == "number" || typeof b == "boolean" ? (T.boundary = 4, T.storage = 4) : b.isVector2 ? (T.boundary = 8, T.storage = 8) : b.isVector3 || b.isColor ? (T.boundary = 16, T.storage = 12) : b.isVector4 ? (T.boundary = 16, T.storage = 16) : b.isMatrix3 ? (T.boundary = 48, T.storage = 48) : b.isMatrix4 ? (T.boundary = 64, T.storage = 64) : b.isTexture ? console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group.") : console.warn("THREE.WebGLRenderer: Unsupported uniform value type.", b), T;
  }
  function g(b) {
    const T = b.target;
    T.removeEventListener("dispose", g);
    const E = a.indexOf(T.__bindingPointIndex);
    a.splice(E, 1), i.deleteBuffer(r[T.id]), delete r[T.id], delete s[T.id];
  }
  function m() {
    for (const b in r)
      i.deleteBuffer(r[b]);
    a = [], r = {}, s = {};
  }
  return {
    bind: c,
    update: l,
    dispose: m
  };
}
class Bm {
  /**
   * Constructs a new WebGL renderer.
   *
   * @param {WebGLRenderer~Options} [parameters] - The configuration parameter.
   */
  constructor(t = {}) {
    const {
      canvas: e = nh(),
      context: n = null,
      depth: r = !0,
      stencil: s = !1,
      alpha: a = !1,
      antialias: o = !1,
      premultipliedAlpha: c = !0,
      preserveDrawingBuffer: l = !1,
      powerPreference: u = "default",
      failIfMajorPerformanceCaveat: f = !1,
      reversedDepthBuffer: d = !1
    } = t;
    this.isWebGLRenderer = !0;
    let p;
    if (n !== null) {
      if (typeof WebGLRenderingContext < "u" && n instanceof WebGLRenderingContext)
        throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");
      p = n.getContextAttributes().alpha;
    } else
      p = a;
    const _ = new Uint32Array(4), y = new Int32Array(4);
    let g = null, m = null;
    const b = [], T = [];
    this.domElement = e, this.debug = {
      /**
       * Enables error checking and reporting when shader programs are being compiled.
       * @type {boolean}
       */
      checkShaderErrors: !0,
      /**
       * Callback for custom error reporting.
       * @type {?Function}
       */
      onShaderError: null
    }, this.autoClear = !0, this.autoClearColor = !0, this.autoClearDepth = !0, this.autoClearStencil = !0, this.sortObjects = !0, this.clippingPlanes = [], this.localClippingEnabled = !1, this.toneMapping = oi, this.toneMappingExposure = 1, this.transmissionResolutionScale = 1;
    const E = this;
    let h = !1;
    this._outputColorSpace = ke;
    let v = 0, x = 0, A = null, M = -1, S = null;
    const R = new xe(), P = new xe();
    let O = null;
    const D = new ee(0);
    let N = 0, F = e.width, $ = e.height, U = 1, z = null, G = null;
    const B = new xe(0, 0, F, $), X = new xe(0, 0, F, $);
    let q = !1;
    const xt = new Rl();
    let Et = !1, J = !1;
    const et = new ge(), gt = new W(), Nt = new xe(), it = { background: null, fog: null, environment: null, overrideMaterial: null, isScene: !0 };
    let _t = !1;
    function vt() {
      return A === null ? U : 1;
    }
    let L = n;
    function It(C, V) {
      return e.getContext(C, V);
    }
    try {
      const C = {
        alpha: !0,
        depth: r,
        stencil: s,
        antialias: o,
        premultipliedAlpha: c,
        preserveDrawingBuffer: l,
        powerPreference: u,
        failIfMajorPerformanceCaveat: f
      };
      if ("setAttribute" in e && e.setAttribute("data-engine", `three.js r${Io}`), e.addEventListener("webglcontextlost", bt, !1), e.addEventListener("webglcontextrestored", Tt, !1), e.addEventListener("webglcontextcreationerror", rt, !1), L === null) {
        const V = "webgl2";
        if (L = It(V, C), L === null)
          throw It(V) ? new Error("Error creating WebGL context with your selected attributes.") : new Error("Error creating WebGL context.");
      }
    } catch (C) {
      throw console.error("THREE.WebGLRenderer: " + C.message), C;
    }
    let lt, ft, ot, zt, St, Ht, ne, ie, I, w, Y, tt, ut, nt, at, j, yt, ct, ht, wt, At, Lt, Mt, Yt;
    function k() {
      lt = new $p(L), lt.init(), Lt = new Pm(L, lt), ft = new Hp(L, lt, t, Lt), ot = new Rm(L, lt), ft.reversedDepthBuffer && d && ot.buffers.depth.setReversed(!0), zt = new Jp(L), St = new mm(), Ht = new Cm(L, lt, ot, St, ft, Lt, zt), ne = new Vp(E), ie = new Yp(E), I = new nf(L), Mt = new zp(L, I), w = new Kp(L, I, zt, Mt), Y = new jp(L, w, I, zt), ht = new Qp(L, ft, Ht), j = new Gp(St), tt = new pm(E, ne, ie, lt, ft, Mt, j), ut = new Fm(E, St), nt = new _m(), at = new Em(lt), ct = new Bp(E, ne, ie, ot, Y, p, c), yt = new Am(E, Y, ft), Yt = new Om(L, zt, ft, ot), wt = new kp(L, lt, zt), At = new Zp(L, lt, zt), zt.programs = tt.programs, E.capabilities = ft, E.extensions = lt, E.properties = St, E.renderLists = nt, E.shadowMap = yt, E.state = ot, E.info = zt;
    }
    k();
    const mt = new Um(E, L);
    this.xr = mt, this.getContext = function() {
      return L;
    }, this.getContextAttributes = function() {
      return L.getContextAttributes();
    }, this.forceContextLoss = function() {
      const C = lt.get("WEBGL_lose_context");
      C && C.loseContext();
    }, this.forceContextRestore = function() {
      const C = lt.get("WEBGL_lose_context");
      C && C.restoreContext();
    }, this.getPixelRatio = function() {
      return U;
    }, this.setPixelRatio = function(C) {
      C !== void 0 && (U = C, this.setSize(F, $, !1));
    }, this.getSize = function(C) {
      return C.set(F, $);
    }, this.setSize = function(C, V, K = !0) {
      if (mt.isPresenting) {
        console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");
        return;
      }
      F = C, $ = V, e.width = Math.floor(C * U), e.height = Math.floor(V * U), K === !0 && (e.style.width = C + "px", e.style.height = V + "px"), this.setViewport(0, 0, C, V);
    }, this.getDrawingBufferSize = function(C) {
      return C.set(F * U, $ * U).floor();
    }, this.setDrawingBufferSize = function(C, V, K) {
      F = C, $ = V, U = K, e.width = Math.floor(C * K), e.height = Math.floor(V * K), this.setViewport(0, 0, C, V);
    }, this.getCurrentViewport = function(C) {
      return C.copy(R);
    }, this.getViewport = function(C) {
      return C.copy(B);
    }, this.setViewport = function(C, V, K, Q) {
      C.isVector4 ? B.set(C.x, C.y, C.z, C.w) : B.set(C, V, K, Q), ot.viewport(R.copy(B).multiplyScalar(U).round());
    }, this.getScissor = function(C) {
      return C.copy(X);
    }, this.setScissor = function(C, V, K, Q) {
      C.isVector4 ? X.set(C.x, C.y, C.z, C.w) : X.set(C, V, K, Q), ot.scissor(P.copy(X).multiplyScalar(U).round());
    }, this.getScissorTest = function() {
      return q;
    }, this.setScissorTest = function(C) {
      ot.setScissorTest(q = C);
    }, this.setOpaqueSort = function(C) {
      z = C;
    }, this.setTransparentSort = function(C) {
      G = C;
    }, this.getClearColor = function(C) {
      return C.copy(ct.getClearColor());
    }, this.setClearColor = function() {
      ct.setClearColor(...arguments);
    }, this.getClearAlpha = function() {
      return ct.getClearAlpha();
    }, this.setClearAlpha = function() {
      ct.setClearAlpha(...arguments);
    }, this.clear = function(C = !0, V = !0, K = !0) {
      let Q = 0;
      if (C) {
        let H = !1;
        if (A !== null) {
          const dt = A.texture.format;
          H = dt === ko || dt === zo || dt === Bo;
        }
        if (H) {
          const dt = A.texture.type, Rt = dt === Gn || dt === Li || dt === Gr || dt === Vr || dt === No || dt === Fo, Ut = ct.getClearColor(), Pt = ct.getClearAlpha(), kt = Ut.r, Wt = Ut.g, Gt = Ut.b;
          Rt ? (_[0] = kt, _[1] = Wt, _[2] = Gt, _[3] = Pt, L.clearBufferuiv(L.COLOR, 0, _)) : (y[0] = kt, y[1] = Wt, y[2] = Gt, y[3] = Pt, L.clearBufferiv(L.COLOR, 0, y));
        } else
          Q |= L.COLOR_BUFFER_BIT;
      }
      V && (Q |= L.DEPTH_BUFFER_BIT), K && (Q |= L.STENCIL_BUFFER_BIT, this.state.buffers.stencil.setMask(4294967295)), L.clear(Q);
    }, this.clearColor = function() {
      this.clear(!0, !1, !1);
    }, this.clearDepth = function() {
      this.clear(!1, !0, !1);
    }, this.clearStencil = function() {
      this.clear(!1, !1, !0);
    }, this.dispose = function() {
      e.removeEventListener("webglcontextlost", bt, !1), e.removeEventListener("webglcontextrestored", Tt, !1), e.removeEventListener("webglcontextcreationerror", rt, !1), ct.dispose(), nt.dispose(), at.dispose(), St.dispose(), ne.dispose(), ie.dispose(), Y.dispose(), Mt.dispose(), Yt.dispose(), tt.dispose(), mt.dispose(), mt.removeEventListener("sessionstart", oe), mt.removeEventListener("sessionend", wn), Xe.stop();
    };
    function bt(C) {
      C.preventDefault(), console.log("THREE.WebGLRenderer: Context Lost."), h = !0;
    }
    function Tt() {
      console.log("THREE.WebGLRenderer: Context Restored."), h = !1;
      const C = zt.autoReset, V = yt.enabled, K = yt.autoUpdate, Q = yt.needsUpdate, H = yt.type;
      k(), zt.autoReset = C, yt.enabled = V, yt.autoUpdate = K, yt.needsUpdate = Q, yt.type = H;
    }
    function rt(C) {
      console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ", C.statusMessage);
    }
    function st(C) {
      const V = C.target;
      V.removeEventListener("dispose", st), Dt(V);
    }
    function Dt(C) {
      Ft(C), St.remove(C);
    }
    function Ft(C) {
      const V = St.get(C).programs;
      V !== void 0 && (V.forEach(function(K) {
        tt.releaseProgram(K);
      }), C.isShaderMaterial && tt.releaseShaderCache(C));
    }
    this.renderBufferDirect = function(C, V, K, Q, H, dt) {
      V === null && (V = it);
      const Rt = H.isMesh && H.matrixWorld.determinant() < 0, Ut = Er(C, V, K, Q, H);
      ot.setMaterial(Q, Rt);
      let Pt = K.index, kt = 1;
      if (Q.wireframe === !0) {
        if (Pt = w.getWireframeAttribute(K), Pt === void 0) return;
        kt = 2;
      }
      const Wt = K.drawRange, Gt = K.attributes.position;
      let te = Wt.start * kt, ce = (Wt.start + Wt.count) * kt;
      dt !== null && (te = Math.max(te, dt.start * kt), ce = Math.min(ce, (dt.start + dt.count) * kt)), Pt !== null ? (te = Math.max(te, 0), ce = Math.min(ce, Pt.count)) : Gt != null && (te = Math.max(te, 0), ce = Math.min(ce, Gt.count));
      const _e = ce - te;
      if (_e < 0 || _e === 1 / 0) return;
      Mt.setup(H, Q, Ut, K, Pt);
      let he, ue = wt;
      if (Pt !== null && (he = I.get(Pt), ue = At, ue.setIndex(he)), H.isMesh)
        Q.wireframe === !0 ? (ot.setLineWidth(Q.wireframeLinewidth * vt()), ue.setMode(L.LINES)) : ue.setMode(L.TRIANGLES);
      else if (H.isLine) {
        let Xt = Q.linewidth;
        Xt === void 0 && (Xt = 1), ot.setLineWidth(Xt * vt()), H.isLineSegments ? ue.setMode(L.LINES) : H.isLineLoop ? ue.setMode(L.LINE_LOOP) : ue.setMode(L.LINE_STRIP);
      } else H.isPoints ? ue.setMode(L.POINTS) : H.isSprite && ue.setMode(L.TRIANGLES);
      if (H.isBatchedMesh)
        if (H._multiDrawInstances !== null)
          qr("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."), ue.renderMultiDrawInstances(H._multiDrawStarts, H._multiDrawCounts, H._multiDrawCount, H._multiDrawInstances);
        else if (lt.get("WEBGL_multi_draw"))
          ue.renderMultiDraw(H._multiDrawStarts, H._multiDrawCounts, H._multiDrawCount);
        else {
          const Xt = H._multiDrawStarts, de = H._multiDrawCounts, re = H._multiDrawCount, qe = Pt ? I.get(Pt).bytesPerElement : 1, zi = St.get(Q).currentProgram.getUniforms();
          for (let Ye = 0; Ye < re; Ye++)
            zi.setValue(L, "_gl_DrawID", Ye), ue.render(Xt[Ye] / qe, de[Ye]);
        }
      else if (H.isInstancedMesh)
        ue.renderInstances(te, _e, H.count);
      else if (K.isInstancedBufferGeometry) {
        const Xt = K._maxInstanceCount !== void 0 ? K._maxInstanceCount : 1 / 0, de = Math.min(K.instanceCount, Xt);
        ue.renderInstances(te, _e, de);
      } else
        ue.render(te, _e);
    };
    function Jt(C, V, K) {
      C.transparent === !0 && C.side === zn && C.forceSinglePass === !1 ? (C.side = Ve, C.needsUpdate = !0, fi(C, V, K), C.side = ci, C.needsUpdate = !0, fi(C, V, K), C.side = zn) : fi(C, V, K);
    }
    this.compile = function(C, V, K = null) {
      K === null && (K = C), m = at.get(K), m.init(V), T.push(m), K.traverseVisible(function(H) {
        H.isLight && H.layers.test(V.layers) && (m.pushLight(H), H.castShadow && m.pushShadow(H));
      }), C !== K && C.traverseVisible(function(H) {
        H.isLight && H.layers.test(V.layers) && (m.pushLight(H), H.castShadow && m.pushShadow(H));
      }), m.setupLights();
      const Q = /* @__PURE__ */ new Set();
      return C.traverse(function(H) {
        if (!(H.isMesh || H.isPoints || H.isLine || H.isSprite))
          return;
        const dt = H.material;
        if (dt)
          if (Array.isArray(dt))
            for (let Rt = 0; Rt < dt.length; Rt++) {
              const Ut = dt[Rt];
              Jt(Ut, K, H), Q.add(Ut);
            }
          else
            Jt(dt, K, H), Q.add(dt);
      }), m = T.pop(), Q;
    }, this.compileAsync = function(C, V, K = null) {
      const Q = this.compile(C, V, K);
      return new Promise((H) => {
        function dt() {
          if (Q.forEach(function(Rt) {
            St.get(Rt).currentProgram.isReady() && Q.delete(Rt);
          }), Q.size === 0) {
            H(C);
            return;
          }
          setTimeout(dt, 10);
        }
        lt.get("KHR_parallel_shader_compile") !== null ? dt() : setTimeout(dt, 10);
      });
    };
    let $t = null;
    function fe(C) {
      $t && $t(C);
    }
    function oe() {
      Xe.stop();
    }
    function wn() {
      Xe.start();
    }
    const Xe = new Ul();
    Xe.setAnimationLoop(fe), typeof self < "u" && Xe.setContext(self), this.setAnimationLoop = function(C) {
      $t = C, mt.setAnimationLoop(C), C === null ? Xe.stop() : Xe.start();
    }, mt.addEventListener("sessionstart", oe), mt.addEventListener("sessionend", wn), this.render = function(C, V) {
      if (V !== void 0 && V.isCamera !== !0) {
        console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");
        return;
      }
      if (h === !0) return;
      if (C.matrixWorldAutoUpdate === !0 && C.updateMatrixWorld(), V.parent === null && V.matrixWorldAutoUpdate === !0 && V.updateMatrixWorld(), mt.enabled === !0 && mt.isPresenting === !0 && (mt.cameraAutoUpdate === !0 && mt.updateCamera(V), V = mt.getCamera()), C.isScene === !0 && C.onBeforeRender(E, C, V, A), m = at.get(C, T.length), m.init(V), T.push(m), et.multiplyMatrices(V.projectionMatrix, V.matrixWorldInverse), xt.setFromProjectionMatrix(et, Tn, V.reversedDepth), J = this.localClippingEnabled, Et = j.init(this.clippingPlanes, J), g = nt.get(C, b.length), g.init(), b.push(g), mt.enabled === !0 && mt.isPresenting === !0) {
        const dt = E.xr.getDepthSensingMesh();
        dt !== null && Me(dt, V, -1 / 0, E.sortObjects);
      }
      Me(C, V, 0, E.sortObjects), g.finish(), E.sortObjects === !0 && g.sort(z, G), _t = mt.enabled === !1 || mt.isPresenting === !1 || mt.hasDepthSensing() === !1, _t && ct.addToRenderList(g, C), this.info.render.frame++, Et === !0 && j.beginShadows();
      const K = m.state.shadowsArray;
      yt.render(K, C, V), Et === !0 && j.endShadows(), this.info.autoReset === !0 && this.info.reset();
      const Q = g.opaque, H = g.transmissive;
      if (m.setupLights(), V.isArrayCamera) {
        const dt = V.cameras;
        if (H.length > 0)
          for (let Rt = 0, Ut = dt.length; Rt < Ut; Rt++) {
            const Pt = dt[Rt];
            hi(Q, H, C, Pt);
          }
        _t && ct.render(C);
        for (let Rt = 0, Ut = dt.length; Rt < Ut; Rt++) {
          const Pt = dt[Rt];
          xn(g, C, Pt, Pt.viewport);
        }
      } else
        H.length > 0 && hi(Q, H, C, V), _t && ct.render(C), xn(g, C, V);
      A !== null && x === 0 && (Ht.updateMultisampleRenderTarget(A), Ht.updateRenderTargetMipmap(A)), C.isScene === !0 && C.onAfterRender(E, C, V), Mt.resetDefaultState(), M = -1, S = null, T.pop(), T.length > 0 ? (m = T[T.length - 1], Et === !0 && j.setGlobalState(E.clippingPlanes, m.state.camera)) : m = null, b.pop(), b.length > 0 ? g = b[b.length - 1] : g = null;
    };
    function Me(C, V, K, Q) {
      if (C.visible === !1) return;
      if (C.layers.test(V.layers)) {
        if (C.isGroup)
          K = C.renderOrder;
        else if (C.isLOD)
          C.autoUpdate === !0 && C.update(V);
        else if (C.isLight)
          m.pushLight(C), C.castShadow && m.pushShadow(C);
        else if (C.isSprite) {
          if (!C.frustumCulled || xt.intersectsSprite(C)) {
            Q && Nt.setFromMatrixPosition(C.matrixWorld).applyMatrix4(et);
            const Rt = Y.update(C), Ut = C.material;
            Ut.visible && g.push(C, Rt, Ut, K, Nt.z, null);
          }
        } else if ((C.isMesh || C.isLine || C.isPoints) && (!C.frustumCulled || xt.intersectsObject(C))) {
          const Rt = Y.update(C), Ut = C.material;
          if (Q && (C.boundingSphere !== void 0 ? (C.boundingSphere === null && C.computeBoundingSphere(), Nt.copy(C.boundingSphere.center)) : (Rt.boundingSphere === null && Rt.computeBoundingSphere(), Nt.copy(Rt.boundingSphere.center)), Nt.applyMatrix4(C.matrixWorld).applyMatrix4(et)), Array.isArray(Ut)) {
            const Pt = Rt.groups;
            for (let kt = 0, Wt = Pt.length; kt < Wt; kt++) {
              const Gt = Pt[kt], te = Ut[Gt.materialIndex];
              te && te.visible && g.push(C, Rt, te, K, Nt.z, Gt);
            }
          } else Ut.visible && g.push(C, Rt, Ut, K, Nt.z, null);
        }
      }
      const dt = C.children;
      for (let Rt = 0, Ut = dt.length; Rt < Ut; Rt++)
        Me(dt[Rt], V, K, Q);
    }
    function xn(C, V, K, Q) {
      const H = C.opaque, dt = C.transmissive, Rt = C.transparent;
      m.setupLightsView(K), Et === !0 && j.setGlobalState(E.clippingPlanes, K), Q && ot.viewport(R.copy(Q)), H.length > 0 && Mn(H, V, K), dt.length > 0 && Mn(dt, V, K), Rt.length > 0 && Mn(Rt, V, K), ot.buffers.depth.setTest(!0), ot.buffers.depth.setMask(!0), ot.buffers.color.setMask(!0), ot.setPolygonOffset(!1);
    }
    function hi(C, V, K, Q) {
      if ((K.isScene === !0 ? K.overrideMaterial : null) !== null)
        return;
      m.state.transmissionRenderTarget[Q.id] === void 0 && (m.state.transmissionRenderTarget[Q.id] = new Di(1, 1, {
        generateMipmaps: !0,
        type: lt.has("EXT_color_buffer_half_float") || lt.has("EXT_color_buffer_float") ? jr : Gn,
        minFilter: Ci,
        samples: 4,
        stencilBuffer: s,
        resolveDepthBuffer: !1,
        resolveStencilBuffer: !1,
        colorSpace: se.workingColorSpace
      }));
      const dt = m.state.transmissionRenderTarget[Q.id], Rt = Q.viewport || R;
      dt.setSize(Rt.z * E.transmissionResolutionScale, Rt.w * E.transmissionResolutionScale);
      const Ut = E.getRenderTarget(), Pt = E.getActiveCubeFace(), kt = E.getActiveMipmapLevel();
      E.setRenderTarget(dt), E.getClearColor(D), N = E.getClearAlpha(), N < 1 && E.setClearColor(16777215, 0.5), E.clear(), _t && ct.render(K);
      const Wt = E.toneMapping;
      E.toneMapping = oi;
      const Gt = Q.viewport;
      if (Q.viewport !== void 0 && (Q.viewport = void 0), m.setupLightsView(Q), Et === !0 && j.setGlobalState(E.clippingPlanes, Q), Mn(C, K, Q), Ht.updateMultisampleRenderTarget(dt), Ht.updateRenderTargetMipmap(dt), lt.has("WEBGL_multisampled_render_to_texture") === !1) {
        let te = !1;
        for (let ce = 0, _e = V.length; ce < _e; ce++) {
          const he = V[ce], ue = he.object, Xt = he.geometry, de = he.material, re = he.group;
          if (de.side === zn && ue.layers.test(Q.layers)) {
            const qe = de.side;
            de.side = Ve, de.needsUpdate = !0, Rn(ue, K, Q, Xt, de, re), de.side = qe, de.needsUpdate = !0, te = !0;
          }
        }
        te === !0 && (Ht.updateMultisampleRenderTarget(dt), Ht.updateRenderTargetMipmap(dt));
      }
      E.setRenderTarget(Ut, Pt, kt), E.setClearColor(D, N), Gt !== void 0 && (Q.viewport = Gt), E.toneMapping = Wt;
    }
    function Mn(C, V, K) {
      const Q = V.isScene === !0 ? V.overrideMaterial : null;
      for (let H = 0, dt = C.length; H < dt; H++) {
        const Rt = C[H], Ut = Rt.object, Pt = Rt.geometry, kt = Rt.group;
        let Wt = Rt.material;
        Wt.allowOverride === !0 && Q !== null && (Wt = Q), Ut.layers.test(K.layers) && Rn(Ut, V, K, Pt, Wt, kt);
      }
    }
    function Rn(C, V, K, Q, H, dt) {
      C.onBeforeRender(E, V, K, Q, H, dt), C.modelViewMatrix.multiplyMatrices(K.matrixWorldInverse, C.matrixWorld), C.normalMatrix.getNormalMatrix(C.modelViewMatrix), H.onBeforeRender(E, V, K, Q, C, dt), H.transparent === !0 && H.side === zn && H.forceSinglePass === !1 ? (H.side = Ve, H.needsUpdate = !0, E.renderBufferDirect(K, V, Q, H, C, dt), H.side = ci, H.needsUpdate = !0, E.renderBufferDirect(K, V, Q, H, C, dt), H.side = zn) : E.renderBufferDirect(K, V, Q, H, C, dt), C.onAfterRender(E, V, K, Q, H, dt);
    }
    function fi(C, V, K) {
      V.isScene !== !0 && (V = it);
      const Q = St.get(C), H = m.state.lights, dt = m.state.shadowsArray, Rt = H.state.version, Ut = tt.getParameters(C, H.state, dt, V, K), Pt = tt.getProgramCacheKey(Ut);
      let kt = Q.programs;
      Q.environment = C.isMeshStandardMaterial ? V.environment : null, Q.fog = V.fog, Q.envMap = (C.isMeshStandardMaterial ? ie : ne).get(C.envMap || Q.environment), Q.envMapRotation = Q.environment !== null && C.envMap === null ? V.environmentRotation : C.envMapRotation, kt === void 0 && (C.addEventListener("dispose", st), kt = /* @__PURE__ */ new Map(), Q.programs = kt);
      let Wt = kt.get(Pt);
      if (Wt !== void 0) {
        if (Q.currentProgram === Wt && Q.lightsStateVersion === Rt)
          return di(C, Ut), Wt;
      } else
        Ut.uniforms = tt.getUniforms(C), C.onBeforeCompile(Ut, E), Wt = tt.acquireProgram(Ut, Pt), kt.set(Pt, Wt), Q.uniforms = Ut.uniforms;
      const Gt = Q.uniforms;
      return (!C.isShaderMaterial && !C.isRawShaderMaterial || C.clipping === !0) && (Gt.clippingPlanes = j.uniform), di(C, Ut), Q.needsLights = Vt(C), Q.lightsStateVersion = Rt, Q.needsLights && (Gt.ambientLightColor.value = H.state.ambient, Gt.lightProbe.value = H.state.probe, Gt.directionalLights.value = H.state.directional, Gt.directionalLightShadows.value = H.state.directionalShadow, Gt.spotLights.value = H.state.spot, Gt.spotLightShadows.value = H.state.spotShadow, Gt.rectAreaLights.value = H.state.rectArea, Gt.ltc_1.value = H.state.rectAreaLTC1, Gt.ltc_2.value = H.state.rectAreaLTC2, Gt.pointLights.value = H.state.point, Gt.pointLightShadows.value = H.state.pointShadow, Gt.hemisphereLights.value = H.state.hemi, Gt.directionalShadowMap.value = H.state.directionalShadowMap, Gt.directionalShadowMatrix.value = H.state.directionalShadowMatrix, Gt.spotShadowMap.value = H.state.spotShadowMap, Gt.spotLightMatrix.value = H.state.spotLightMatrix, Gt.spotLightMap.value = H.state.spotLightMap, Gt.pointShadowMap.value = H.state.pointShadowMap, Gt.pointShadowMatrix.value = H.state.pointShadowMatrix), Q.currentProgram = Wt, Q.uniformsList = null, Wt;
    }
    function Bi(C) {
      if (C.uniformsList === null) {
        const V = C.currentProgram.getUniforms();
        C.uniformsList = Us.seqWithValue(V.seq, C.uniforms);
      }
      return C.uniformsList;
    }
    function di(C, V) {
      const K = St.get(C);
      K.outputColorSpace = V.outputColorSpace, K.batching = V.batching, K.batchingColor = V.batchingColor, K.instancing = V.instancing, K.instancingColor = V.instancingColor, K.instancingMorph = V.instancingMorph, K.skinning = V.skinning, K.morphTargets = V.morphTargets, K.morphNormals = V.morphNormals, K.morphColors = V.morphColors, K.morphTargetsCount = V.morphTargetsCount, K.numClippingPlanes = V.numClippingPlanes, K.numIntersection = V.numClipIntersection, K.vertexAlphas = V.vertexAlphas, K.vertexTangents = V.vertexTangents, K.toneMapping = V.toneMapping;
    }
    function Er(C, V, K, Q, H) {
      V.isScene !== !0 && (V = it), Ht.resetTextureUnits();
      const dt = V.fog, Rt = Q.isMeshStandardMaterial ? V.environment : null, Ut = A === null ? E.outputColorSpace : A.isXRRenderTarget === !0 ? A.texture.colorSpace : fr, Pt = (Q.isMeshStandardMaterial ? ie : ne).get(Q.envMap || Rt), kt = Q.vertexColors === !0 && !!K.attributes.color && K.attributes.color.itemSize === 4, Wt = !!K.attributes.tangent && (!!Q.normalMap || Q.anisotropy > 0), Gt = !!K.morphAttributes.position, te = !!K.morphAttributes.normal, ce = !!K.morphAttributes.color;
      let _e = oi;
      Q.toneMapped && (A === null || A.isXRRenderTarget === !0) && (_e = E.toneMapping);
      const he = K.morphAttributes.position || K.morphAttributes.normal || K.morphAttributes.color, ue = he !== void 0 ? he.length : 0, Xt = St.get(Q), de = m.state.lights;
      if (Et === !0 && (J === !0 || C !== S)) {
        const Ne = C === S && Q.id === M;
        j.setState(Q, C, Ne);
      }
      let re = !1;
      Q.version === Xt.__version ? (Xt.needsLights && Xt.lightsStateVersion !== de.state.version || Xt.outputColorSpace !== Ut || H.isBatchedMesh && Xt.batching === !1 || !H.isBatchedMesh && Xt.batching === !0 || H.isBatchedMesh && Xt.batchingColor === !0 && H.colorTexture === null || H.isBatchedMesh && Xt.batchingColor === !1 && H.colorTexture !== null || H.isInstancedMesh && Xt.instancing === !1 || !H.isInstancedMesh && Xt.instancing === !0 || H.isSkinnedMesh && Xt.skinning === !1 || !H.isSkinnedMesh && Xt.skinning === !0 || H.isInstancedMesh && Xt.instancingColor === !0 && H.instanceColor === null || H.isInstancedMesh && Xt.instancingColor === !1 && H.instanceColor !== null || H.isInstancedMesh && Xt.instancingMorph === !0 && H.morphTexture === null || H.isInstancedMesh && Xt.instancingMorph === !1 && H.morphTexture !== null || Xt.envMap !== Pt || Q.fog === !0 && Xt.fog !== dt || Xt.numClippingPlanes !== void 0 && (Xt.numClippingPlanes !== j.numPlanes || Xt.numIntersection !== j.numIntersection) || Xt.vertexAlphas !== kt || Xt.vertexTangents !== Wt || Xt.morphTargets !== Gt || Xt.morphNormals !== te || Xt.morphColors !== ce || Xt.toneMapping !== _e || Xt.morphTargetsCount !== ue) && (re = !0) : (re = !0, Xt.__version = Q.version);
      let qe = Xt.currentProgram;
      re === !0 && (qe = fi(Q, V, H));
      let zi = !1, Ye = !1, br = !1;
      const pe = qe.getUniforms(), Je = Xt.uniforms;
      if (ot.useProgram(qe.program) && (zi = !0, Ye = !0, br = !0), Q.id !== M && (M = Q.id, Ye = !0), zi || S !== C) {
        ot.buffers.depth.getReversed() && C.reversedDepth !== !0 && (C._reversedDepth = !0, C.updateProjectionMatrix()), pe.setValue(L, "projectionMatrix", C.projectionMatrix), pe.setValue(L, "viewMatrix", C.matrixWorldInverse);
        const Oe = pe.map.cameraPosition;
        Oe !== void 0 && Oe.setValue(L, gt.setFromMatrixPosition(C.matrixWorld)), ft.logarithmicDepthBuffer && pe.setValue(
          L,
          "logDepthBufFC",
          2 / (Math.log(C.far + 1) / Math.LN2)
        ), (Q.isMeshPhongMaterial || Q.isMeshToonMaterial || Q.isMeshLambertMaterial || Q.isMeshBasicMaterial || Q.isMeshStandardMaterial || Q.isShaderMaterial) && pe.setValue(L, "isOrthographic", C.isOrthographicCamera === !0), S !== C && (S = C, Ye = !0, br = !0);
      }
      if (H.isSkinnedMesh) {
        pe.setOptional(L, H, "bindMatrix"), pe.setOptional(L, H, "bindMatrixInverse");
        const Ne = H.skeleton;
        Ne && (Ne.boneTexture === null && Ne.computeBoneTexture(), pe.setValue(L, "boneTexture", Ne.boneTexture, Ht));
      }
      H.isBatchedMesh && (pe.setOptional(L, H, "batchingTexture"), pe.setValue(L, "batchingTexture", H._matricesTexture, Ht), pe.setOptional(L, H, "batchingIdTexture"), pe.setValue(L, "batchingIdTexture", H._indirectTexture, Ht), pe.setOptional(L, H, "batchingColorTexture"), H._colorsTexture !== null && pe.setValue(L, "batchingColorTexture", H._colorsTexture, Ht));
      const Qe = K.morphAttributes;
      if ((Qe.position !== void 0 || Qe.normal !== void 0 || Qe.color !== void 0) && ht.update(H, K, qe), (Ye || Xt.receiveShadow !== H.receiveShadow) && (Xt.receiveShadow = H.receiveShadow, pe.setValue(L, "receiveShadow", H.receiveShadow)), Q.isMeshGouraudMaterial && Q.envMap !== null && (Je.envMap.value = Pt, Je.flipEnvMap.value = Pt.isCubeTexture && Pt.isRenderTargetTexture === !1 ? -1 : 1), Q.isMeshStandardMaterial && Q.envMap === null && V.environment !== null && (Je.envMapIntensity.value = V.environmentIntensity), Ye && (pe.setValue(L, "toneMappingExposure", E.toneMappingExposure), Xt.needsLights && Ot(Je, br), dt && Q.fog === !0 && ut.refreshFogUniforms(Je, dt), ut.refreshMaterialUniforms(Je, Q, U, $, m.state.transmissionRenderTarget[C.id]), Us.upload(L, Bi(Xt), Je, Ht)), Q.isShaderMaterial && Q.uniformsNeedUpdate === !0 && (Us.upload(L, Bi(Xt), Je, Ht), Q.uniformsNeedUpdate = !1), Q.isSpriteMaterial && pe.setValue(L, "center", H.center), pe.setValue(L, "modelViewMatrix", H.modelViewMatrix), pe.setValue(L, "normalMatrix", H.normalMatrix), pe.setValue(L, "modelMatrix", H.matrixWorld), Q.isShaderMaterial || Q.isRawShaderMaterial) {
        const Ne = Q.uniformsGroups;
        for (let Oe = 0, Qs = Ne.length; Oe < Qs; Oe++) {
          const pi = Ne[Oe];
          Yt.update(pi, qe), Yt.bind(pi, qe);
        }
      }
      return qe;
    }
    function Ot(C, V) {
      C.ambientLightColor.needsUpdate = V, C.lightProbe.needsUpdate = V, C.directionalLights.needsUpdate = V, C.directionalLightShadows.needsUpdate = V, C.pointLights.needsUpdate = V, C.pointLightShadows.needsUpdate = V, C.spotLights.needsUpdate = V, C.spotLightShadows.needsUpdate = V, C.rectAreaLights.needsUpdate = V, C.hemisphereLights.needsUpdate = V;
    }
    function Vt(C) {
      return C.isMeshLambertMaterial || C.isMeshToonMaterial || C.isMeshPhongMaterial || C.isMeshStandardMaterial || C.isShadowMaterial || C.isShaderMaterial && C.lights === !0;
    }
    this.getActiveCubeFace = function() {
      return v;
    }, this.getActiveMipmapLevel = function() {
      return x;
    }, this.getRenderTarget = function() {
      return A;
    }, this.setRenderTargetTextures = function(C, V, K) {
      const Q = St.get(C);
      Q.__autoAllocateDepthBuffer = C.resolveDepthBuffer === !1, Q.__autoAllocateDepthBuffer === !1 && (Q.__useRenderToTexture = !1), St.get(C.texture).__webglTexture = V, St.get(C.depthTexture).__webglTexture = Q.__autoAllocateDepthBuffer ? void 0 : K, Q.__hasExternalTextures = !0;
    }, this.setRenderTargetFramebuffer = function(C, V) {
      const K = St.get(C);
      K.__webglFramebuffer = V, K.__useDefaultFramebuffer = V === void 0;
    };
    const Pe = L.createFramebuffer();
    this.setRenderTarget = function(C, V = 0, K = 0) {
      A = C, v = V, x = K;
      let Q = !0, H = null, dt = !1, Rt = !1;
      if (C) {
        const Pt = St.get(C);
        if (Pt.__useDefaultFramebuffer !== void 0)
          ot.bindFramebuffer(L.FRAMEBUFFER, null), Q = !1;
        else if (Pt.__webglFramebuffer === void 0)
          Ht.setupRenderTarget(C);
        else if (Pt.__hasExternalTextures)
          Ht.rebindTextures(C, St.get(C.texture).__webglTexture, St.get(C.depthTexture).__webglTexture);
        else if (C.depthBuffer) {
          const Gt = C.depthTexture;
          if (Pt.__boundDepthTexture !== Gt) {
            if (Gt !== null && St.has(Gt) && (C.width !== Gt.image.width || C.height !== Gt.image.height))
              throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");
            Ht.setupDepthRenderbuffer(C);
          }
        }
        const kt = C.texture;
        (kt.isData3DTexture || kt.isDataArrayTexture || kt.isCompressedArrayTexture) && (Rt = !0);
        const Wt = St.get(C).__webglFramebuffer;
        C.isWebGLCubeRenderTarget ? (Array.isArray(Wt[V]) ? H = Wt[V][K] : H = Wt[V], dt = !0) : C.samples > 0 && Ht.useMultisampledRTT(C) === !1 ? H = St.get(C).__webglMultisampledFramebuffer : Array.isArray(Wt) ? H = Wt[K] : H = Wt, R.copy(C.viewport), P.copy(C.scissor), O = C.scissorTest;
      } else
        R.copy(B).multiplyScalar(U).floor(), P.copy(X).multiplyScalar(U).floor(), O = q;
      if (K !== 0 && (H = Pe), ot.bindFramebuffer(L.FRAMEBUFFER, H) && Q && ot.drawBuffers(C, H), ot.viewport(R), ot.scissor(P), ot.setScissorTest(O), dt) {
        const Pt = St.get(C.texture);
        L.framebufferTexture2D(L.FRAMEBUFFER, L.COLOR_ATTACHMENT0, L.TEXTURE_CUBE_MAP_POSITIVE_X + V, Pt.__webglTexture, K);
      } else if (Rt) {
        const Pt = V;
        for (let kt = 0; kt < C.textures.length; kt++) {
          const Wt = St.get(C.textures[kt]);
          L.framebufferTextureLayer(L.FRAMEBUFFER, L.COLOR_ATTACHMENT0 + kt, Wt.__webglTexture, K, Pt);
        }
      } else if (C !== null && K !== 0) {
        const Pt = St.get(C.texture);
        L.framebufferTexture2D(L.FRAMEBUFFER, L.COLOR_ATTACHMENT0, L.TEXTURE_2D, Pt.__webglTexture, K);
      }
      M = -1;
    }, this.readRenderTargetPixels = function(C, V, K, Q, H, dt, Rt, Ut = 0) {
      if (!(C && C.isWebGLRenderTarget)) {
        console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");
        return;
      }
      let Pt = St.get(C).__webglFramebuffer;
      if (C.isWebGLCubeRenderTarget && Rt !== void 0 && (Pt = Pt[Rt]), Pt) {
        ot.bindFramebuffer(L.FRAMEBUFFER, Pt);
        try {
          const kt = C.textures[Ut], Wt = kt.format, Gt = kt.type;
          if (!ft.textureFormatReadable(Wt)) {
            console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");
            return;
          }
          if (!ft.textureTypeReadable(Gt)) {
            console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");
            return;
          }
          V >= 0 && V <= C.width - Q && K >= 0 && K <= C.height - H && (C.textures.length > 1 && L.readBuffer(L.COLOR_ATTACHMENT0 + Ut), L.readPixels(V, K, Q, H, Lt.convert(Wt), Lt.convert(Gt), dt));
        } finally {
          const kt = A !== null ? St.get(A).__webglFramebuffer : null;
          ot.bindFramebuffer(L.FRAMEBUFFER, kt);
        }
      }
    }, this.readRenderTargetPixelsAsync = async function(C, V, K, Q, H, dt, Rt, Ut = 0) {
      if (!(C && C.isWebGLRenderTarget))
        throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");
      let Pt = St.get(C).__webglFramebuffer;
      if (C.isWebGLCubeRenderTarget && Rt !== void 0 && (Pt = Pt[Rt]), Pt)
        if (V >= 0 && V <= C.width - Q && K >= 0 && K <= C.height - H) {
          ot.bindFramebuffer(L.FRAMEBUFFER, Pt);
          const kt = C.textures[Ut], Wt = kt.format, Gt = kt.type;
          if (!ft.textureFormatReadable(Wt))
            throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");
          if (!ft.textureTypeReadable(Gt))
            throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");
          const te = L.createBuffer();
          L.bindBuffer(L.PIXEL_PACK_BUFFER, te), L.bufferData(L.PIXEL_PACK_BUFFER, dt.byteLength, L.STREAM_READ), C.textures.length > 1 && L.readBuffer(L.COLOR_ATTACHMENT0 + Ut), L.readPixels(V, K, Q, H, Lt.convert(Wt), Lt.convert(Gt), 0);
          const ce = A !== null ? St.get(A).__webglFramebuffer : null;
          ot.bindFramebuffer(L.FRAMEBUFFER, ce);
          const _e = L.fenceSync(L.SYNC_GPU_COMMANDS_COMPLETE, 0);
          return L.flush(), await ih(L, _e, 4), L.bindBuffer(L.PIXEL_PACK_BUFFER, te), L.getBufferSubData(L.PIXEL_PACK_BUFFER, 0, dt), L.deleteBuffer(te), L.deleteSync(_e), dt;
        } else
          throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.");
    }, this.copyFramebufferToTexture = function(C, V = null, K = 0) {
      const Q = Math.pow(2, -K), H = Math.floor(C.image.width * Q), dt = Math.floor(C.image.height * Q), Rt = V !== null ? V.x : 0, Ut = V !== null ? V.y : 0;
      Ht.setTexture2D(C, 0), L.copyTexSubImage2D(L.TEXTURE_2D, K, 0, 0, Rt, Ut, H, dt), ot.unbindTexture();
    };
    const on = L.createFramebuffer(), jt = L.createFramebuffer();
    this.copyTextureToTexture = function(C, V, K = null, Q = null, H = 0, dt = null) {
      dt === null && (H !== 0 ? (qr("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."), dt = H, H = 0) : dt = 0);
      let Rt, Ut, Pt, kt, Wt, Gt, te, ce, _e;
      const he = C.isCompressedTexture ? C.mipmaps[dt] : C.image;
      if (K !== null)
        Rt = K.max.x - K.min.x, Ut = K.max.y - K.min.y, Pt = K.isBox3 ? K.max.z - K.min.z : 1, kt = K.min.x, Wt = K.min.y, Gt = K.isBox3 ? K.min.z : 0;
      else {
        const Qe = Math.pow(2, -H);
        Rt = Math.floor(he.width * Qe), Ut = Math.floor(he.height * Qe), C.isDataArrayTexture ? Pt = he.depth : C.isData3DTexture ? Pt = Math.floor(he.depth * Qe) : Pt = 1, kt = 0, Wt = 0, Gt = 0;
      }
      Q !== null ? (te = Q.x, ce = Q.y, _e = Q.z) : (te = 0, ce = 0, _e = 0);
      const ue = Lt.convert(V.format), Xt = Lt.convert(V.type);
      let de;
      V.isData3DTexture ? (Ht.setTexture3D(V, 0), de = L.TEXTURE_3D) : V.isDataArrayTexture || V.isCompressedArrayTexture ? (Ht.setTexture2DArray(V, 0), de = L.TEXTURE_2D_ARRAY) : (Ht.setTexture2D(V, 0), de = L.TEXTURE_2D), L.pixelStorei(L.UNPACK_FLIP_Y_WEBGL, V.flipY), L.pixelStorei(L.UNPACK_PREMULTIPLY_ALPHA_WEBGL, V.premultiplyAlpha), L.pixelStorei(L.UNPACK_ALIGNMENT, V.unpackAlignment);
      const re = L.getParameter(L.UNPACK_ROW_LENGTH), qe = L.getParameter(L.UNPACK_IMAGE_HEIGHT), zi = L.getParameter(L.UNPACK_SKIP_PIXELS), Ye = L.getParameter(L.UNPACK_SKIP_ROWS), br = L.getParameter(L.UNPACK_SKIP_IMAGES);
      L.pixelStorei(L.UNPACK_ROW_LENGTH, he.width), L.pixelStorei(L.UNPACK_IMAGE_HEIGHT, he.height), L.pixelStorei(L.UNPACK_SKIP_PIXELS, kt), L.pixelStorei(L.UNPACK_SKIP_ROWS, Wt), L.pixelStorei(L.UNPACK_SKIP_IMAGES, Gt);
      const pe = C.isDataArrayTexture || C.isData3DTexture, Je = V.isDataArrayTexture || V.isData3DTexture;
      if (C.isDepthTexture) {
        const Qe = St.get(C), Ne = St.get(V), Oe = St.get(Qe.__renderTarget), Qs = St.get(Ne.__renderTarget);
        ot.bindFramebuffer(L.READ_FRAMEBUFFER, Oe.__webglFramebuffer), ot.bindFramebuffer(L.DRAW_FRAMEBUFFER, Qs.__webglFramebuffer);
        for (let pi = 0; pi < Pt; pi++)
          pe && (L.framebufferTextureLayer(L.READ_FRAMEBUFFER, L.COLOR_ATTACHMENT0, St.get(C).__webglTexture, H, Gt + pi), L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER, L.COLOR_ATTACHMENT0, St.get(V).__webglTexture, dt, _e + pi)), L.blitFramebuffer(kt, Wt, Rt, Ut, te, ce, Rt, Ut, L.DEPTH_BUFFER_BIT, L.NEAREST);
        ot.bindFramebuffer(L.READ_FRAMEBUFFER, null), ot.bindFramebuffer(L.DRAW_FRAMEBUFFER, null);
      } else if (H !== 0 || C.isRenderTargetTexture || St.has(C)) {
        const Qe = St.get(C), Ne = St.get(V);
        ot.bindFramebuffer(L.READ_FRAMEBUFFER, on), ot.bindFramebuffer(L.DRAW_FRAMEBUFFER, jt);
        for (let Oe = 0; Oe < Pt; Oe++)
          pe ? L.framebufferTextureLayer(L.READ_FRAMEBUFFER, L.COLOR_ATTACHMENT0, Qe.__webglTexture, H, Gt + Oe) : L.framebufferTexture2D(L.READ_FRAMEBUFFER, L.COLOR_ATTACHMENT0, L.TEXTURE_2D, Qe.__webglTexture, H), Je ? L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER, L.COLOR_ATTACHMENT0, Ne.__webglTexture, dt, _e + Oe) : L.framebufferTexture2D(L.DRAW_FRAMEBUFFER, L.COLOR_ATTACHMENT0, L.TEXTURE_2D, Ne.__webglTexture, dt), H !== 0 ? L.blitFramebuffer(kt, Wt, Rt, Ut, te, ce, Rt, Ut, L.COLOR_BUFFER_BIT, L.NEAREST) : Je ? L.copyTexSubImage3D(de, dt, te, ce, _e + Oe, kt, Wt, Rt, Ut) : L.copyTexSubImage2D(de, dt, te, ce, kt, Wt, Rt, Ut);
        ot.bindFramebuffer(L.READ_FRAMEBUFFER, null), ot.bindFramebuffer(L.DRAW_FRAMEBUFFER, null);
      } else
        Je ? C.isDataTexture || C.isData3DTexture ? L.texSubImage3D(de, dt, te, ce, _e, Rt, Ut, Pt, ue, Xt, he.data) : V.isCompressedArrayTexture ? L.compressedTexSubImage3D(de, dt, te, ce, _e, Rt, Ut, Pt, ue, he.data) : L.texSubImage3D(de, dt, te, ce, _e, Rt, Ut, Pt, ue, Xt, he) : C.isDataTexture ? L.texSubImage2D(L.TEXTURE_2D, dt, te, ce, Rt, Ut, ue, Xt, he.data) : C.isCompressedTexture ? L.compressedTexSubImage2D(L.TEXTURE_2D, dt, te, ce, he.width, he.height, ue, he.data) : L.texSubImage2D(L.TEXTURE_2D, dt, te, ce, Rt, Ut, ue, Xt, he);
      L.pixelStorei(L.UNPACK_ROW_LENGTH, re), L.pixelStorei(L.UNPACK_IMAGE_HEIGHT, qe), L.pixelStorei(L.UNPACK_SKIP_PIXELS, zi), L.pixelStorei(L.UNPACK_SKIP_ROWS, Ye), L.pixelStorei(L.UNPACK_SKIP_IMAGES, br), dt === 0 && V.generateMipmaps && L.generateMipmap(de), ot.unbindTexture();
    }, this.initRenderTarget = function(C) {
      St.get(C).__webglFramebuffer === void 0 && Ht.setupRenderTarget(C);
    }, this.initTexture = function(C) {
      C.isCubeTexture ? Ht.setTextureCube(C, 0) : C.isData3DTexture ? Ht.setTexture3D(C, 0) : C.isDataArrayTexture || C.isCompressedArrayTexture ? Ht.setTexture2DArray(C, 0) : Ht.setTexture2D(C, 0), ot.unbindTexture();
    }, this.resetState = function() {
      v = 0, x = 0, A = null, ot.reset(), Mt.reset();
    }, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
  }
  /**
   * Defines the coordinate system of the renderer.
   *
   * In `WebGLRenderer`, the value is always `WebGLCoordinateSystem`.
   *
   * @type {WebGLCoordinateSystem|WebGPUCoordinateSystem}
   * @default WebGLCoordinateSystem
   * @readonly
   */
  get coordinateSystem() {
    return Tn;
  }
  /**
   * Defines the output color space of the renderer.
   *
   * @type {SRGBColorSpace|LinearSRGBColorSpace}
   * @default SRGBColorSpace
   */
  get outputColorSpace() {
    return this._outputColorSpace;
  }
  set outputColorSpace(t) {
    this._outputColorSpace = t;
    const e = this.getContext();
    e.drawingBufferColorSpace = se._getDrawingBufferColorSpace(t), e.unpackColorSpace = se._getUnpackColorSpace();
  }
}
const zm = [
  "自动编排",
  "弹性上浮",
  "侧滑刹停",
  "翻页",
  "横向擦入",
  "旋转落位",
  "纵深弹出",
  "拉伸回弹",
  "弧线飞入",
  "糖印盖章",
  "摇摆接力",
  "花瓣展开",
  "波浪落笔"
];
function $r(i, t = 1) {
  const e = (Math.cos(11.5 * i) + 0.448 * Math.sin(11.5 * i)) * Math.exp(-5.15 * i) * (1 - pt((i - 0.64) / 0.36)), n = (1 - i) ** 3;
  return 1 - n - t * (e - n);
}
function km(i, t) {
  const e = 9 * i, n = (Math.cos(e) + 0.7 * Math.sin(e)) * Math.exp(-6.3 * i), r = (1 + 10 * i) * Math.exp(-10 * i);
  return (r + t * (n - r)) * (1 - pt((i - 0.68) / 0.32));
}
function Hm(i, t, e, n, r, s, a = !1, o = 1) {
  const c = t - i.time;
  if (c < 0) return null;
  const __ylg = Math.max(1, i.end - i.time), l = i.letter ? (__ylg < 180 ? Math.min(200, Math.max(110, __ylg * 0.9 + 50)) : Math.min(420, 236 + 0.25 * __ylg)) : Math.min(760, Math.max(490, 418 + (i.end - i.onset) * 0.42)), u = a ? 1 : Bt((c + 24) / l), __yls = Math.max(s, i.end + 260), f = a ? +(t >= __yls) : pt((t - __yls) / 435);
  if (f >= 1) return null;
  const d = km(u, o), p = o * Math.sin(11 * u) * Math.exp(-3.8 * u) * (1 - u) ** 2, _ = a ? 0 : Math.sin(Math.PI * Bt(c / Math.max(540, i.end - i.onset))) ** 2 * o, y = Math.sin(u * Math.PI) ** 2 * (1 - u) ** 2, g = i.row % 2 ? -1 : 1;
  let m = 0, b = 0, T = 0, E = 0, h = 0, v = 0, x = 1, A = 1, M = 0;
  const S = i.word % 2 ? -1 : 1;
  if (n === 12)
    b = -d * 0.39 + y * 0.44, T = -d * 76, E = -0.73 * d, v = S * 0.123 * d, x = 1 - 0.27 * d, A = 1 - 0.54 * d + 0.09 * p;
  else
    switch (n) {
      case 8:
        T = d * 231, E = -d * 0.46, v = S * 0.29 * d, x = 1 + 0.22 * d + 0.1 * p, A = 1 + 0.16 * d - 0.14 * p;
        break;
      case 9:
        m = -0.42 * d, b = S * 0.56 * d + 0.16 * y, v = S * 0.62 * d, h = -0.74 * d, x = A = 1 - 0.34 * d;
        break;
      case 10:
        h = S * 1.38 * d, E = d * 0.52, m = -S * 0.32 * d, T = -226 * d, A = 1 - 0.25 * d;
        break;
      case 11:
        m = S * 0.18 * d, b = -0.57 * d + 0.16 * Math.sin(4 * d), E = -0.58 * d, v = 0.19 * d, A = 1 - 0.41 * d, x = 1 + 0.15 * d;
        break;
      case 0:
        b = -d * 0.66 + y * 0.2, A = 1 - 0.46 * d + 0.18 * y, v = -0.12 * d;
        break;
      case 1:
        m = g * (d * 1.04 - y * 0.12), x = 1 + 0.35 * d, h = -g * 0.46 * d;
        break;
      case 2:
        E = g * 1.52 * d, b = -g * 0.42 * d, T = -144 * d;
        break;
      case 3:
        M = 1 - pt(u * 2.65), m = -0.13 * d;
        break;
      case 4:
        v = g * (-1.12 * d + 0.16 * y), b = 0.73 * d, x = A = 1 - 0.53 * d;
        break;
      case 5:
        T = 346 * d - 75 * y, h = g * 0.69 * d, x = A = 1 + 0.28 * d;
        break;
      case 6:
        x = 1 + 0.39 * d - 0.17 * y, A = 1 - 0.76 * d + 0.26 * y, b = -0.3 * d;
        break;
      case 7:
        m = -0.82 * d, b = 0.5 * Math.sin(Math.PI * d), v = 0.69 * d;
        break;
    }
  switch (r) {
    case 0:
      b += f * 0.82, v += f * 0.23;
      break;
    case 1:
      h -= f * 1.49, m -= 0.28 * f;
      break;
    case 2:
      x *= 1 + 0.29 * f, A *= 1 - f;
      break;
    case 3:
      T -= f * 360, x *= 1 - 0.55 * f, A *= 1 - 0.55 * f;
      break;
    case 4:
      v -= f * g * 0.99, b -= f * 0.74;
      break;
    case 5:
      m -= f * 1.2, b += Math.sin(f * Math.PI) * 0.28;
      break;
    case 6:
      E += f * 1.47, T += f * 155;
      break;
    case 7:
      M = Math.max(M, f), m += f * 0.14;
      break;
  }
  x *= 1 - 0.128 * p, A *= 1 + 0.165 * p, T += 42 * _ - 72 * d, h += g * (0.27 * d - 0.075 * p), E += 0.15 * p;
  const R = a ? 0 : 0.17 * y + 0.021 * _, P = i.w * x * (1 + R);
  return {
    x: i.x + e * m - P * M * 0.5,
    y: i.y + e * b,
    z: T,
    rx: E,
    ry: h,
    rz: i.rot + v,
    w: P * (1 - M),
    h: i.h * A * (1 + R),
    crop: 1 - M,
    opacity: pt(u * 5.8) * (1 - f),
    accent: R
  };
}
const Z = "#fffdf3";
function Wn(i, t = i) {
  const e = document.createElement("canvas");
  return e.width = Math.ceil(i), e.height = Math.ceil(t), e.getContext("2d");
}
const Gm = `
  varying vec2 v;
  void main() {
    v=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`, Vm = `
  varying vec2 v;
  uniform vec2 size,ends;
  uniform vec3 tint;
  uniform float edge, alpha, pitch, shift, sweep;
  uniform int shape, pattern;
  float cover(float sd){
    float a=max(fwidth(sd)*.65,.32);
    return 1.-smoothstep(-a,a,sd);
  }
  void main(){
    vec2 p=(v-.5)*size;
    float d;
    float radius=min(size.x,size.y)*.5-1.;
    if (shape==1 || shape==2){
      d=length(p)-radius;
      if(shape==2){
        float a=atan(p.y,p.x);
        float center=(ends.x+ends.y)*sweep*.5;
        float delta=abs(mod(a-center+3.141593,6.283186)-3.141593);
        d=max(max(d,-d-edge),(delta-(ends.y-ends.x)*sweep*.5)*radius);
      }
    } else if(shape==3){
      float mid=sin(p.x*6.283185/pitch+shift*.08)*(size.y*.48-edge);
      d=abs(p.y-mid)-edge*.5;
    } else if(shape==4){
      vec2 q=abs(p);
      d=min(max(q.x-edge,q.y-radius),max(q.y-edge,q.x-radius));
    } else if(shape==5){
      vec2 q=sqrt(abs(p)/radius);
      d=(q.x+q.y-1.)*radius;
    } else if(shape==6){
      float theta=atan(p.y,p.x);
      d=length(p)-radius*(.85+.145*cos(theta*edge));
    } else if(shape==7){
      vec2 q=abs(p)-size*.5+edge;
      d=abs(length(max(q,0.))+min(max(q.x,q.y),0.)-edge+11.)-9.;
    } else if(shape==8) {
      vec2 q=abs(p)/(size*.5);
      d=(q.x+q.y-1.)*radius;
    } else {
      float r=min(edge,radius);
      vec2 q=abs(p)-size*.5+r+1.;
      d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;
    }
    float mask=cover(d);
    if(shape==0 || shape==3)mask*=cover(max(ends.x-v.x,v.x-ends.y)*size.x);
    vec2 cell=(p+vec2(shift,0.))/pitch;
    vec2 f=abs(fract(cell)-.5);
    if(pattern==1)mask*=cover((length(f)-.145)*pitch);
    else if(pattern==2)mask*=cover((abs(fract(cell.x+cell.y)-.5)-.21)*pitch);
    else if(pattern==3)mask*=cover(min(f.x,f.y)*pitch-1.25);
    else if(pattern==4){
      vec2 f2=fract(cell);
      float edge2=min(min(f2.x,1.-f2.x),min(f2.y,1.-f2.y))*pitch;
      mask*=cover(sign(sin(cell.x*3.14159)*sin(cell.y*3.14159))*edge2);
    }
    else if(pattern==5)mask*=cover((f.x-.28)*pitch);
    else if(pattern==6)mask*=cover(cos(atan(p.y,p.x)*pitch+shift*.02)+.14);
    else if(pattern==7){
      vec2 uv=cell+.31*sin(cell.yx*1.42);
      mask*=cover(sin(uv.x*3.14159)*sin(uv.y*3.14159));
    } else if(pattern==8) {
      mask*=cover((abs(fract(cell.y+abs(fract(cell.x)-.5)*.86)-.5)-.097)*pitch);
    }
    float glaze=.06+.20*smoothstep(.0,1.2,v.y+.25*(1.-v.x))+.18*exp(-abs(d+5.)*.17);
    gl_FragColor=vec4(mix(tint,vec3(1.),glaze),mask*alpha);
    #include <colorspace_fragment>
  }`;
function Ua(i, t, e) {
  const n = {
    shape: { value: ["bar", "circle", "arc", "wave", "tick", "diamond", "flower", "ticket", "shard"].indexOf(e.shape) },
    pattern: {
      value: ["solid", "dots", "stripes", "grid", "check", "dash", "rays", "warp", "steps"].indexOf(e.print ?? "solid")
    },
    size: { value: new qt(e.w, e.h) },
    tint: { value: new ee(e.color) },
    ends: { value: new qt(0, 1) },
    edge: { value: e.radius ?? 0 },
    sweep: { value: (e.sweep ?? 1) * Math.PI * 2 },
    pitch: { value: e.pitch ?? 32 },
    shift: { value: 0 },
    alpha: { value: e.opacity ?? 1 }
  }, r = new sn({
    uniforms: n,
    vertexShader: Gm,
    fragmentShader: Vm,
    transparent: !0,
    depthTest: !1,
    depthWrite: !1
  }), s = new Se(t, r);
  i.add(s), s.renderOrder = e.z, s.position.set(e.x, e.y, e.z);
  const a = e.shape === "arc" || e.shape === "bar" || e.shape === "wave";
  return {
    mesh: s,
    animate(o, c, l, u, f, d = 0, p = 0, _ = 0) {
      const y = e.delay < 0, g = Bt(y ? (o + e.delay) / 0.49 : (c - e.delay) / 0.29), m = pt((l - (y ? 0.25 : 0.015) + Math.max(0, e.delay) * 0.11) / (y ? 0.55 : 0.43));
      if (s.visible = g > 0 && m < 1, !s.visible) return;
      const b = pt(g), T = $r(g, 0.52), E = _ * Math.exp(-((e.x - d) ** 2 + (e.y - p) ** 2) / 33e4);
      n.alpha.value = e.opacity ?? 1, s.position.z = e.z + E * 68, s.rotation.x = 0.065 * Math.sin(u * 0.7 + e.angle) * (1 + E), s.position.x = e.x + (e.x - d) * 0.058 * E, s.position.y = e.y + (e.y - p) * 0.074 * E;
      const h = a ? 1 : T * (1 - m) * (1 + f * (y ? 0.022 : 0.075) + E * 0.095), v = e.shape === "bar" && e.h < 165 ? Bt(g * 2) * (1 - m) : 1;
      s.scale.set(e.w * h, e.h * h * v * (a ? 1 + E * 0.14 : 1), 1), s.rotation.z = e.angle + (e.spin ?? 0) * u + (e.shape === "arc" ? -0.52 * (1 - b) + 0.65 * m : 0), a && n.ends.value.set(m, b), n.shift.value = (e.speed ?? 0) * u + E * 12;
    },
    dispose() {
      r.dispose(), i.remove(s);
    }
  };
}
const { cos: nr, sin: Un, PI: zl } = Math, Wm = 2 * zl;
function Xo(i) {
  i.lineCap = "round", i.lineJoin = "round";
  const t = (o, c, l = 0) => {
    const u = new Path2D(o);
    l ? (i.strokeStyle = c, i.lineWidth = l, i.stroke(u)) : (i.fillStyle = c, i.fill(u));
  };
  return { path: t, box: (o, c, l, u, f, d, p = 0) => {
    i.beginPath(), i.roundRect(o, c, l, u, f), p ? (i.lineWidth = p, i.strokeStyle = d, i.stroke()) : (i.fillStyle = d, i.fill());
  }, orb: (o, c, l, u, f = 0, d = 0, p = Wm) => {
    i.beginPath(), i.arc(o, c, l, d, p), f ? (i.strokeStyle = u, i.lineWidth = f, i.stroke()) : (i.fillStyle = u, i.fill());
  }, fade: (o, c, l, u, ...f) => {
    const d = i.createLinearGradient(o, c, o + l, c + u);
    return f.forEach((p, _) => d.addColorStop(_ / (f.length - 1), p)), d;
  }, star: (o, c, l, u) => {
    i.save(), i.translate(o, c), i.scale(l, l), t("M0 -1 Q.09 -.09 1 0 Q.09 .09 0 1 Q-.09 .09 -1 0 Q-.09 -.09 0 -1", u), i.restore();
  }, turn: (o, c, l, u) => {
    i.save(), i.translate(o, c), i.rotate(l), u(), i.restore();
  } };
}
function Xm(i, t) {
  const e = Wn(1440, 936);
  e.scale(0.72, 0.72), e.translate(1e3, 650);
  const { box: n, path: r, orb: s, fade: a, star: o, turn: c } = Xo(e), [l, u, f, d, p, _, y, g, m] = t, b = [u, f, d, p, Z];
  function T(h, v, x) {
    for (let A = -670; A < 700; A += h)
      for (let M = -1040; M < 1100; M += h) s(M + A % 2 * h * 0.5, A, v, x);
  }
  const E = (...h) => n(-1050, -710, 2100, 1420, 0, a(-400, -620, 680, 1250, ...h));
  switch (i) {
    case 24:
      E(d, u, f), T(55, 6, "#ffffff85"), c(0, 0, -0.108, () => {
        n(-827, -416, 1654, 866, 38, _ + "5c"), n(-830, -435, 1660, 867, 34, Z);
        for (let h = 0; h < 35; h++)
          for (const v of [-409, 380])
            c(-786 + 46 * h, v, -0.46, () => n(-11, 0, 25, 32, 3, h % 2 ? d : y + "a8"));
        n(-808, -355, 1616, 706, 27, a(0, -372, 0, 734, l, Z, l));
        for (const h of [79, 93, 116]) s(654, -224, h, g + "a9", 5);
        for (let h = 0; h < 4; h++) r("M363 " + (-252 + 17 * h) + " q52 -16 104 0 t104 0 t104 0", g + "85", 5);
        o(659, -230, 51, y + "a1");
        for (let h = 0; h < 3; h++) n(-745, 172 + h * 36, 257 - h * 46, 6, 2, p + "a6");
      });
      break;
    case 25:
      E(f, l, d);
      for (let h = 0; h < 12; h++)
        c(-996 + h * 193, -40 + Un(h * 2.1) * 461, Un(h) * 0.2, () => {
          n(-156, -93, 312, 186, 71, b[h % 4] + "95"), r("M-64 80 q-5 37 -43 56 q82 -9 103 -56", b[h % 4] + "95");
          for (let v = -1; v <= 1; v++) s(v * 63, 0, 16, "#ffffffba");
        });
      break;
    case 26:
      E(d, l, f), c(0, 0, -0.102, () => {
        for (let h = 0; h < 17; h++) {
          const v = -1090 + 136 * h;
          n(v, -799, 128, 1210, 28, a(v, 0, 130, 0, Z, l, Z)), n(v, 388, 128, 24, 11, p + "95"), [2, 6].includes(h % 7) || n(v + 89, -791, 87, 656, 31, a(v, 0, 174, 0, _, p, g));
        }
        n(-1210, 456, 2420, 23, 7, Z);
      });
      break;
    case 27:
      E(u, l, p), T(47, 5, "#ffffff88");
      for (const h of [1, -1])
        e.save(), e.scale(h, 1), r(
          "M-23 18 C301 72 273 464 867 306 L734 453 L834 566 C336 574 255 186 -23 18",
          a(32, 0, 772, 530, g, p, Z, f, y)
        ), r("M0 6 C439 -516 813 -536 728 -65 C650 212 309 114 0 6 Z", a(-20, -280, 737, 457, y, u, Z, u, y)), r("M59 3 Q683 -192 718 -43 C635 189 325 103 59 3", a(0, -67, 48, 219, p, _, u)), r("M86 -64 Q556 -460 671 -256", Z, 12), e.restore();
      n(-117, -124, 234, 249, 81, a(-96, 0, 212, 0, p, Z, u, g));
      break;
    case 28:
      E(f, l, d), T(32, 3, "#ffffffbe"), c(283, -5, 0.077, () => {
        n(-650, -488, 1304, 998, 53, _ + "73"), n(-650, -503, 1304, 990, 53, Z), n(-625, -477, 1255, 941, 40, a(0, -470, 0, 948, d, l, u));
        for (let h = 0; h < 46; h++) n(312 + h * 5, 334, 1 + h % 3, 69, 1, _ + "9a");
        for (let h = 0; h < 4; h++) s(487 - h * 74, -367, 24, b[h]);
      });
      break;
    case 29:
      E(p, f, l);
      for (let h = 0; h < 21; h++) {
        const v = (h - 10) * 104, x = 114 + 242 * (1 + nr(h * 1.35));
        n(v, -675, 5, x, 2, Z), s(v, -675 + x, 15, Z), o(v, -621 + x, 38, Z);
        for (let A = 0; A < 3; A++) s(v, 530 - A * 57 + nr(h) * 54, 24 - A * 6, b[(h + A) % 5]);
      }
      break;
    case 30:
      E(d, f, u), c(0, 0, 0.18, () => {
        for (let h = -14; h < 15; h++)
          n(-1320, h * 83, 2640, 4, 0, "#ffffff96"), n(h * 83, -890, 4, 1780, 0, "#ffffff96");
      });
      for (let h = 0; h < 4; h++)
        c(h % 2 ? 723 : -710, h < 2 ? -404 : 416, h % 2 ? -0.42 : 0.5, () => {
          n(-244, -95, 488, 190, 9, p + "a0");
          for (let v = 0; v < 10; v++) n(-216 + v * 46, -77, 29, 19, 6, Z);
          for (let v = 0; v < 5; v++) n(-214 + v * 91, -39, 80, 109, 7, b[v]);
        });
      break;
    case 31:
      E(u, d, p);
      for (let h = 0; h < 46; h++) {
        const v = 1074 * Un(h * 17), x = 644 * nr(h * 2.3), A = 19 + 69 * (1 + nr(h * 4.7));
        s(v, x, A, a(v - A, x - A, 2 * A, 2 * A, "#ffffffbd", l + "22", b[h % 4] + "82", "#fffffff0")), s(v, x, A, Z + "99", 3), s(v, x, A * 0.78, Z, Math.max(3, 0.064 * A), 3.78, 4.54);
      }
      break;
    case 32:
      E(p, u, f), c(0, 0, -0.26, () => {
        for (let h = 0; h < 28; h++) {
          const v = 865 * Un(h * 3.9), x = (h - 14) * 61;
          n(v - 842, x, 843, 13 + h % 4 * 11, 26, a(v - 808, 0, 800, 0, "#ffffff00", b[h % 5], Z)), o(v, x + 14, 39 + h % 4 * 18, Z);
        }
      });
      break;
    case 33:
      E(d, p, u), T(59, 5, "#ffffffb4");
      for (const h of [-1, 1]) {
        e.save(), e.scale(h, 1);
        for (let v = 4; v >= 0; v--)
          c(0, 16 * v, 0, () => {
            const x = "M0 -351 Q311 -522 821 -403 L821 393 Q330 295 0 454 Z";
            r(x, v ? v === 4 ? _ : b[v] : a(0, 0, 820, 0, p, Z, l, Z)), r(x, Z, 5);
          });
        for (let v = 0; v < 9; v++) r("M58 " + (-229 + v * 72) + " q363 -108 688 -17", p + "77", 3);
        r("M584 -437 L668 -427 L668 -234 L625 -282 L584 -242 Z", y), e.restore();
      }
      break;
    case 34:
      E(d, Z, f);
      for (let h = 0; h < 2; h++) {
        const v = h ? 359 : -345;
        e.save(), e.translate(0, v), e.scale(1, h ? -1 : 1);
        for (let x = 0; x < 2; x++) {
          const A = a(0, -300, 0, 490, h ? f : u, x ? Z : p, x ? Z : g);
          n(-1100, -410, 2200, 413, 0, A);
          for (let M = -10; M <= 10; M++)
            n(M * 115 - 62, -165, 124, 235 + 79 * (1 + Un(M * 2.25)) - (x ? 39 : 0), 62, A);
        }
        for (let x = 0; x < 19; x++)
          c((x - 9) * 112, -43 + 84 * Un(x * 2), x * 1.47, () => n(-32, -10, 64, 20, 10, b[x % 4]));
        e.restore();
      }
      break;
    case 35:
      E(_, p, d);
      for (let h = -3; h <= 3; h++)
        r("M" + h * 300 + " -660 l-301 941 h602 Z", a(0, -560, 0, 882, "#ffffffc4", "#ffffff04"));
      for (let h = 0; h < 8; h++) {
        const v = 42 + 18 * 1.64 ** h, x = (v - 42) * 0.64, A = (v + 16) * 0.62;
        for (let M = -32; M < 32; M++)
          r(
            "M" + M * A + " " + v + " h" + A + " L" + (M + 1) * (A + x * 0.62) + " " + (v + x) + " h" + (-A - x * 0.62) + "Z",
            (M + h) % 2 ? Z + "b3" : p + "68"
          );
      }
      break;
    case 36:
      E(d, l, f);
      for (const h of [-1, 1]) r("M-506 -31 L" + (-506 + h * 321) + " 661", Z, 49);
      for (let h = 0; h < 13; h++) s(h * 172 - 1e3, 667, 161 + 88 * Un(2 * h), Z);
      break;
    case 37:
      E(f, u, p);
      for (let h = 0; h < 6; h++)
        c(0, 43, 0, () => {
          const v = 1.67 - h * 0.178;
          e.scale(v, v), r(
            "M0 372 C-117 251 -590 -13 -368 -254 C-225 -404 -68 -294 0 -166 C59 -300 227 -405 368 -254 C590 -13 124 247 0 372",
            h % 2 ? Z + "7a" : y + "65",
            32
          );
        });
      for (let h = -1200; h < 1100; h += 494) r("M" + h + " 28 h115 l63 -148 65 283 77 -201 43 66 h131", Z, 9);
      break;
    case 38:
      for (let h = -7; h < 7; h++) {
        const v = h * 178;
        n(v, -712, 180, 1424, 0, a(v, 0, 181, 0, b[(h + 10) % 4], Z, b[(h + 9) % 4])), r("M" + v + " -655 l178 420 v-420 Z", "#ffffffb2"), r("M" + v + " 655 l178 -420 v420 Z", _ + "40"), o(v + 90, 416 * nr(h * zl), 52, Z);
      }
      break;
    case 39:
      E(m, _, p, u);
      for (let h = 0; h < 168; h++) o(999 * Un(428.1 * h), 639 * nr(h * 4.23), h % 9 ? 4 + h % 7 : 36, Z);
      for (let h = 0; h < 4; h++)
        c(
          460 + 146 * h,
          -373 + h * 48,
          -0.41,
          () => n(-412, -5, 414, 10, 6, a(-410, 0, 410, 0, "#ffffff00", Z))
        );
      e.save(), e.translate(-524, -235), e.rotate(-0.4), r("M45 -181 A192 192 0 1 0 182 77 A167 167 0 0 1 45 -181", "#fff1b7"), e.restore();
      for (let h = 0; h < 12; h++) s(-1054 + h * 201, 651 + Un(h * 1.48) * 63, 183, b[h % 5] + "c8");
      break;
  }
  return e.canvas;
}
const { cos: Na, sin: hn, PI: dn, max: Dr, min: Fa } = Math;
function qm(i, t) {
  const e = Wn(936), { orb: n, turn: r, box: s, fade: a, star: o } = Xo(e);
  if (e.translate(468, 468), i === 28) {
    n(0, 0, 450, a(-341, -370, 710, 746, t[8], t[5], t[4], t[8], t[5]));
    for (let c = 0; c < 32; c++) n(0, 0, 180 + c * 8, Z + "60", c % 4 ? 1 : 4);
    for (const c of [0, dn])
      e.beginPath(), e.moveTo(0, 0), e.arc(0, 0, 449, c, c + 0.44), e.fillStyle = "#ffffff52", e.fill();
    n(0, 0, 164, t[2]), n(0, 0, 144, Z, 5), n(0, 0, 29, Z), o(-22, -79, 43, Z);
  } else {
    for (const c of [221, 362, 400]) n(0, 0, c, Z, 16);
    n(0, 0, 379, t[7], 13);
    for (let c = 0; c < 12; c++)
      r(0, 0, c * dn / 6, () => {
        s(-7, 0, 14, 396, 7, Z), n(0, 390, 56, t[1 + c % 4]), n(0, 390, 51, Z, 8), o(0, 390, 35, Z);
      });
    n(0, 0, 63, t[6]), o(0, 0, 45, Z);
  }
  return e.canvas;
}
function Ym(i, t, e, n) {
  const r = Wn(Math.min(3072, Math.max(88, Math.round(280 * n))), 280), { box: s, path: a, orb: o, fade: c, star: l, turn: u } = Xo(r), f = r.canvas.width, d = t[e % 4 + 1], p = t[5], _ = c(0, 0, f, 280, Z, d, t[2], Z);
  switch (i) {
    case 25: {
      s(12, 18, f - 24, 209, 84, p + "88"), s(12, 7, f - 24, 209, 84, Z), s(22, 17, f - 44, 188, 76, _);
      const y = e % 2 ? f * 0.77 : f * 0.23;
      r.translate(y, 186), r.scale(e % 2 ? -1 : 1, 1), a("M-24 0 Q-15 41 -54 80 Q30 62 66 0", Z);
      break;
    }
    case 26:
      s(6, 19, f - 12, 257, 23, p), s(6, 4, f - 12, 253, 23, Z), s(14, 16, f - 28, 203, 17, _), s(f * 0.32, 231, f * 0.36, 8, 4, d);
      break;
    case 29:
      s(12, 7, f - 24, 266, 72, Z), s(20, 15, f - 40, 250, 63, _), o(f / 2, 25, 10, p);
      break;
    case 30:
      s(8, 29, f - 16, 247, 9, p + "69"), s(7, 21, f - 16, 246, 8, Z), s(21, 37, f - 44, 186, 4, _), u(f * 0.48, 23, e % 2 ? -0.089 : 0.11, () => s(-77, -18, 154, 36, 3, t[3] + "db"));
      for (let y = 0; y < 3; y++) l(f * 0.5 + (y - 1) * 32, 245, 13, t[6]);
      break;
    case 31:
      r.translate(f / 2, 140), r.scale(f / 280, 1), o(0, 0, 133, c(-63, -127, 172, 269, "#ffffffeb", d + "a1", Z + "6d", t[4] + "db", Z)), o(0, 0, 132, Z, 6), o(0, 0, 115, Z, 10, 3.7, 4.34), o(-24, -112, 8, Z);
      break;
    case 38:
      s(6, 6, f - 12, 268, 36, _), s(12, 12, f - 24, 256, 30, Z, 8);
      break;
  }
  return r.canvas;
}
function $m(i, t, e, n, r, s, a, o) {
  const c = s(Xm(i, r), -440), l = c.material.map;
  l.wrapS = l.wrapT = Bs, l.offset.set(-0.27, -0.27), l.repeat.set(1.54, 1.54);
  const u = i === 28 || i === 36 ? s(qm(i, r), -297) : null, f = i === 25 || i === 30, d = [];
  if ([25, 26, 29, 30, 31, 38].includes(i))
    for (const b of t) {
      const T = d.at(-1);
      T && T[0].row === b.row && (f || b.word === T[0].word) ? T.push(b) : d.push([b]);
    }
  const p = d.slice(0, 30).map((b, T) => {
    const E = b[0], h = b.at(-1), v = (h.x + h.advance / 2 + E.x - E.advance / 2) / 2, x = (E.y + h.y) / 2, A = E.rot, M = (h.x - E.x + (E.advance + h.advance) * 0.5) / Dr(0.8, Na(A)), S = Dr(...b.map((D) => D.h)), R = M + n * (f ? 1.12 : i === 31 ? 0.88 : 0.58), P = S * (f ? 1.27 : i === 31 ? 1.18 : 1.05), O = s(Ym(i, r, T, R / P), 142 + T * 0.01);
    return { first: E, set: b, x: v, y: x, rot: A, w: R, height: P, mesh: O };
  }), _ = p.filter((b) => i === 29 && b.first.row % 8 === 0).map((b) => ({ p: b, cord: o.make(a, "strand", Z, 102) })), y = [24, 27, 32, 33, 34, 37, 39].includes(i) ? Array.from(
    { length: 13 },
    (b, T) => o.make(a, T === 0 ? "star" : "pearl", T === 0 ? r[6] : T % 3 ? Z : r[2], 107 + T)
  ) : [], g = t.filter((b, T) => T === 0 || b.onset !== t[T - 1].onset), m = i === 35 ? t.map((b) => {
    const T = new Se(
      b.mesh.geometry,
      new Ii({
        map: b.mesh.material.map,
        transparent: !0,
        depthTest: !1,
        depthWrite: !1,
        color: r[3]
      })
    );
    return T.renderOrder = 105, b.mesh.parent.add(T), T;
  }) : [];
  return {
    animate(b, T, E, h, v, x, A, M) {
      const S = x * (E ? pt(h * 1.94) * (1 - pt((v - 0.26) / 0.66)) : 1), R = 1.24 * (1 + 0.019 * A + 0.016 * M);
      if (c.position.set(16 * hn(T * 0.62), 12 * hn(T * 0.81), -318), c.scale.set(e * 1.31 * 1.54 * R, 1320 * 1.54 * R, 1), c.rotation.set(
        E * 0.043 * Na(T * 0.51),
        0.043 * hn(T * 0.38),
        0.017 * hn(T * 0.66)
      ), c.material.opacity = S * (i === 39 ? 1 : 0.93), u) {
        const P = E ? $r(Bt((h - 0.16) * 1.54), 0.53) : 1, O = (i === 28 ? 1012 : 948) * Fa(1, Math.sqrt(e / 1470)) * P * (1 + A * 0.071);
        u.position.set(-e * (i === 28 ? 0.453 : 0.372), i === 28 ? 0 : 19, -202), u.rotation.z = (i === 28 ? -0.76 : 0.24) * T + A * 0.086, u.scale.set(O, O, 1), u.material.opacity = S;
      }
      for (const [P, { first: O, set: D, x: N, y: F, rot: $, w: U, height: z, mesh: G }] of p.entries()) {
        const B = b - O.onset, X = E ? Bt((B + 67) / 425) : +(B >= 0), q = E ? pt((v - 0.034 * (P % 4)) / 0.58) : 0;
        if (G.visible = X > 0 && q < 1, !G.visible) continue;
        let xt = 0;
        for (const it of D) xt = Dr(xt, hn(dn * Bt((b - it.onset) / 437)));
        const Et = $r(X, 0.72) * (1 - q), J = E * xt, et = (O.depth + D[D.length - 1].depth) * 0.5 - 36, gt = 1 - et / 1292, Nt = i === 30 ? -0.034 * z : i === 25 ? -0.092 * z : i === 26 ? -0.111 * z : 0;
        G.position.set(
          N * gt,
          (F + Nt + n * ((i === 26 ? -0.21 : 0.046) * J - (1 - Et) * 0.29)) * gt,
          et
        ), G.rotation.set(
          (1 - Et) * (i === 30 ? -1.3 : 0.57),
          i === 38 ? (P % 2 ? 1 : -1) * (0.36 + 0.55 * (1 - Et)) : 0,
          $ + (1 - Et) * (P % 2 ? 0.18 : -0.18)
        ), G.scale.set(U * gt * Et, z * gt * Et * (1 + J * 0.06), 1), G.material.opacity = x * pt(X * 3);
      }
      if (_.forEach(({ p: P, cord: O }) => {
        const D = P.mesh.position.y + P.height * 0.4;
        O.visible = P.mesh.visible, O.position.set(P.mesh.position.x, (D + 812) / 2, P.mesh.position.z - 7), O.scale.set(8, Dr(1, (812 - D) / 2), 8), O.material.uniforms.alpha.value = P.mesh.material.opacity;
      }), y.length) {
        let P = 0;
        for (const D of g) P += pt((b - D.onset) / Dr(315, Fa(840, D.end - D.onset)));
        const O = E ? P / g.length : 1;
        y.forEach((D, N) => {
          const F = Bt(O - 0.018 * N), $ = hn(F * 2 * dn);
          let U = e * 0.87 * (F - 0.5), z = 316 + 87 * $;
          switch (i) {
            case 24:
              z = 297 + U * 0.105 + 53 * hn(3 * dn * F);
              break;
            case 27:
              U = e * 0.372 * $, z = 209 * hn(4 * dn * F);
              break;
            case 32:
              z = U * 0.266 - 271;
              break;
            case 33:
              z = -242 + 86 * hn(F * dn * 2) ** 2;
              break;
            case 34:
              z = 284 + 53 * hn(9 * dn * F);
              break;
            case 37:
              z = -280 + 104 * hn(8 * dn * F) ** 7;
              break;
            case 39:
              U = -U, z = 388 + U * 0.19 - 73 * $;
              break;
          }
          const G = 37 * Na(F * dn * 3);
          D.visible = F > 0, D.position.set(U, z, G), D.scale.setScalar((N ? 18 - N * 0.88 : 56) * Fa(1, e / 1150) * (1 + 0.23 * A)), D.rotation.set(0.32, T, dn * 2 * F), D.material.uniforms.alpha.value = S * (1 - N * 0.049);
        });
      }
      m.forEach((P, O) => {
        const D = t[O].mesh;
        P.visible = D.visible, P.visible && (P.position.set(D.position.x, -326 - D.position.y * 0.42, D.position.z - 68), P.rotation.set(-D.rotation.x, D.rotation.y, -D.rotation.z), P.scale.set(D.scale.x, -D.scale.y * 0.42, 1), P.material.opacity = D.material.opacity * 0.42);
      });
    },
    dispose() {
      for (const b of m) b.material.dispose();
      for (const b of y) b.material.dispose();
      for (const b of _) b.cord.material.dispose();
    }
  };
}
const ni = 24, Gs = [
  "糖霜邮局",
  "果汁对话",
  "跳跳琴键",
  "蝴蝶绸带",
  "水晶唱盘",
  "垂珠字帘",
  "双拍相纸",
  "泡泡星系",
  "流星滑道",
  "薄荷书页",
  "焦糖布丁",
  "镜面舞池",
  "糖果摩天轮",
  "心动电波",
  "折扇糖纸",
  "星夜摇曲"
], Si = ni + Gs.length + 1;
function Km(i, t) {
  const e = t.length > 11, n = /[a-zA-Z]/.test(t);
  return i === 29 ? n || e ? -0.72 : 0.55 : [25, 30, 33, 38].includes(i) ? t.length >= 5 ? 0.22 : -0.33 : [26, 31, 35, 36].includes(i) ? e ? -0.26 : 0.26 : 0;
}
function Zm(i, t, e, n) {
  const r = e < 890, s = t === 29 && i.length >= 2 && i.length <= 18 && i.every((S) => S.w <= 1.24 && !/[a-zA-Z]/.test(S.text)), a = i.at(-1).word + 1, { min: o, max: c, sin: l, cos: u, abs: f, PI: d } = Math, p = [], _ = [25, 26, 29, 30, 31, 38, 40, 42, 43].includes(t), y = i.find((S) => S.mark.key || S.mark.held)?.word ?? Math.floor((a - 1) * 0.5);
  for (const S of i) {
    const R = S.word;
    let P = 1;
    t === 24 && (P = R === 0 ? 1.28 : 0.94), (t === 27 || t === 37) && (P = R === y ? 1.41 : 0.86), t === 28 && (P = R === 0 ? 1.32 : 0.91), t === 31 && (P = 1 + 0.14 * u(R * 2.6)), t === 32 && (P = 0.78 + 0.52 * (R + 1) / a), t === 34 && (P = R === a - 1 ? 1.25 : 0.92), t === 39 && (P = R === y ? 1.26 : 1), t === 40 && (P = 0.84 + 0.33 * (R + 1) / a), t === 41 && (P = R === y ? 1.29 : 0.93), t === 42 && (P = 1.23 - 0.42 * R / a), t === 43 && (P = R === y ? 1.32 : 0.96), t === 44 && (P = 1 + 0.16 * l(R * 1.77)), t === 45 && (P = a < 2 ? 1 : 1.38 - 0.59 * Math.abs(2 * R / (a - 1) - 1)), S.scale = o(s ? 1.12 : 1.45, S.scale * P), S.span = S.w * S.scale, _ && S.time === S.onset && (S.space += t === 31 ? 0.62 : 0.33), (t === 38 || t === 26) && (S.space += 0.105);
  }
  if (s) {
    const S = [], R = r ? 5 : 3;
    let P = [];
    for (let O = 0; O < i.length; ) {
      let D = O + 1;
      for (; D < i.length && i[D].onset === i[O].onset; ) D++;
      const N = i.slice(O, D);
      for (P.length && P.length + N.length > R && (S.push(P), P = []); N.length > R; ) S.push(N.splice(0, R));
      P.push(...N), O = D;
    }
    P.length && S.push(P), S.forEach(
      (O, D) => O.forEach((N, F) => {
        const $ = ((S.length - 1) / 2 - D) * 1.75, U = ((O.length - 1) / 2 - F) * 1.55 + 0.31 * u(D * 2.64);
        p.push({ g: N, x: $, y: U, row: D * 8 + F, rot: 0.035 * l(D * 2 + F), z: 54 * u(2 * D) });
      })
    );
  } else {
    const S = (z) => z.reduce((G, B, X) => G + B.span + (X ? B.space : 0), 0), R = (t === 30 || t === 33) && !r && a >= 2 && S(i) < 16, P = [24, 25, 28, 30, 33, 34, 38, 40, 42, 43].includes(t) && a > 1 && S(i) > 3.2, O = S(i), D = r ? 4.85 : [26, 31, 32, 35, 36, 37, 41, 44, 45].includes(t) ? 11.4 : 8, N = R ? 2 : o(r ? 5 : 4, c(P ? 2 : 1, Math.ceil(O / D))), F = [];
    let $ = 0;
    for (let z = 0; z < N && $ < i.length; z++) {
      const G = i.slice($);
      if (z === N - 1) {
        F.push(G);
        break;
      }
      const B = S(G) / (N - z);
      let X = 0, q = 1 / 0, xt = 0;
      for (let Et = 0; Et < G.length - 1; Et++) {
        const J = G[Et];
        if (xt += J.span + (Et ? J.space : 0), /^[!！?？，。,、.」]/.test(G[Et + 1].text)) continue;
        const et = f(xt - B) + (J.onset === G[Et + 1].onset ? 1.5 : 0);
        if (et < q && (q = et, X = Et + 1), xt > B + 2) break;
      }
      if (!X) {
        F.push(G);
        break;
      }
      F.push(G.slice(0, X)), $ += X;
    }
    const U = F.map(S);
    F.forEach((z, G) => {
      const B = G % 2 ? 1 : -1, X = F.length, q = [25, 30, 31, 38, 40, 42, 43, 44].includes(t) ? 2.23 : 1.89;
      let xt = ((X - 1) * 0.5 - G) * q, Et = 0, J = 0;
      t === 24 && (J = 0.108), t === 25 && (Et = B * 1.41, J = -B * 0.065), t === 28 && (Et = U[G] * 0.5, J = -0.077), t === 32 && (Et = B * 0.68, J = 0.26), t === 34 && (Et = -U[G] * 0.5, J = 0.02), t === 38 && (J = 0.13 * B, Et = B * 0.75), t === 40 && (Et = -B * 1.41, J = Math.min(0.21, 1 / U[G])), t === 42 && (Et = B * 1.32, J = -Math.min(0.18, 0.85 / U[G])), t === 43 && (Et = B * 0.58, J = B * Math.min(0.19, 0.91 / U[G])), R && X === 2 && (Et = B * (U[1 - G] / 2 + 0.68), xt = t === 30 ? -B * 0.63 : 0, J = t === 30 ? -B * 0.14 : B * 0.115);
      let et = -U[G] / 2;
      z.forEach((gt, Nt) => {
        Nt && (et += gt.space);
        const it = et + gt.span * 0.5, _t = 2 * it / U[G], vt = gt.word;
        et += gt.span;
        let L = 0, It = 0, lt = B * 32;
        switch (t) {
          case 40:
            L = 0.17 * l(vt * 2.46), lt = B * 104 + _t * 67;
            break;
          case 41:
            L = 0.96 * _t * _t + 0.26 * _t, It = 0.42 * _t + 0.07, lt = 107 - 292 * _t * _t;
            break;
          case 42:
            L = 0.31 * u(_t * 3.5), It = -0.18 * l(_t * 3.5), lt = -_t * 132 - B * 58;
            break;
          case 43:
            L = -B * 0.48 * _t * _t, It = -B * 0.29 * _t, lt = B * 117 * u(_t * 2.1);
            break;
          case 44:
            L = 0.48 * l(3.67 * _t + 0.5), It = 0.296 * u(_t * 3.67 + 0.5), lt = -163 * u(3.67 * _t + 0.5);
            break;
          case 45:
            L = 0.32 * u(_t * d) + 0.14 * l(vt * 3), It = -0.186 * l(_t * d), lt = 212 * u(_t * d);
            break;
          case 25:
            lt = B * 75;
            break;
          case 26:
            L = vt % 2 ? 0.36 : -0.29, It = 0.07 * l(vt * 3.7), lt = vt % 2 ? 74 : -67;
            break;
          case 27:
            L = 0.46 * _t * _t, It = 0.23 * _t, lt = 103 * u(_t * d);
            break;
          case 28:
            lt = 97 * _t;
            break;
          case 29:
            L = 0.49 * u(vt * 2.5), lt = 76 * l(vt * 1.7);
            break;
          case 30:
            lt = B * 82;
            break;
          case 31:
            L = 0.51 * l(vt * 2.32 + 0.6), It = 0.153 * u(vt * 2.32 + 0.6), lt = 93 * l(vt * 3.8);
            break;
          case 32:
            lt = _t * 147;
            break;
          case 33:
            lt = -B * _t * 94;
            break;
          case 35:
            L = 0.11 * l(vt * 2.8), lt = -f(_t) * 102;
            break;
          case 36:
            L = 0.49 - 1.13 * _t * _t, It = -0.41 * _t, lt = -139 * _t * _t;
            break;
          case 37:
            L = 0.35 * l(vt * 2.62), It = 0.09 * u(vt * 2.62), lt = vt === y ? 112 : -37;
            break;
          case 38:
            L = (vt % 2 ? 1 : -1) * 0.125, It = 0.12 * u(vt * d), lt = 83 * u(vt * d);
            break;
          case 39:
            L = 0.46 * l(_t * 2.4), It = 0.185 * u(_t * 2.4), lt = 93 * l(_t * 2.4);
            break;
        }
        X > 1 && !R && (L *= 0.51, It *= 0.59), p.push({ g: gt, x: Et + it * u(J), y: xt + it * l(J) + L, rot: It + J, z: lt, row: G });
      });
    });
  }
  let g = 1 / 0, m = -1 / 0, b = -1 / 0, T = 1 / 0;
  for (const { g: S, x: R, y: P, rot: O } of p) {
    const D = S.span * 0.5 + 0.1 + f(l(O)) * S.scale * 0.48, N = 0.61 * S.scale + f(l(O)) * S.span * 0.5;
    g = o(g, R - D), m = c(m, R + D), b = c(b, P + N), T = o(T, P - N);
  }
  const E = t === 28 ? 0.61 : t === 30 ? 0.635 : t === 33 ? 0.68 : _ ? 0.645 : 0.684, h = t === 35 ? 369 : t === 30 ? 435 : n ? 484 : 548, v = o(328, e * (r ? 0.7 : E) / (m - g), h / (b - T)), x = r ? 0 : e * (t === 28 ? 0.094 : t === 36 ? 0.035 : t === 39 ? 0.042 : 0), A = (n ? 44 : 0) + (t === 35 ? 74 : t === 34 ? -48 : t === 39 ? -18 : 0);
  return { glyphs: p.map(({ g: S, x: R, y: P, rot: O, z: D, row: N }) => ({
    text: S.text,
    word: S.word,
    row: N,
    mark: S.mark,
    image: S.image,
    time: S.time,
    onset: S.onset,
    end: S.end,
    advance: S.span * v,
    x: (R - (g + m) / 2) * v + x,
    y: (P - (b + T) / 2) * v + A,
    rot: O,
    depth: D,
    w: (S.w + S.pad) * S.scale * v,
    h: S.h * S.scale * v
  })), em: v, bottom: A - (b - T) * v / 2 };
}
const { sin: He, cos: jn, PI: nn } = Math, ii = 34, Kr = 35, Vs = 36, pr = 37, zr = 38, kr = 39, rr = 40, Jm = ["凌空骤落", "云间侧滑", "螺旋坠井", "二段踏空", "流星斜坠", "糖纸翻落", "下坠混剪"], Jc = (i) => i >= ii && i < rr;
function Qm(i, t) {
  const e = 0.37 + 0.63 * pt((t - 830) / 1410);
  return [
    [0, -5300, -90],
    [0.42, -4910, -590],
    [0, -5650, -300],
    [0.12, -4650, 80],
    [0.82, -5860, -1090],
    [0.19, -5090, -410]
  ][i - ii].map((n) => n * e);
}
function kl(i, t) {
  const e = Bt((t - 0.105) / 0.815);
  if (i === pr) return 0.36 * pt(e / 0.54) + 0.64 * pt((e - 0.45) / 0.55);
  const n = e * (0.59 + 0.41 * e);
  return n * n * (3 - 2 * n);
}
function Hl(i, t, e, n) {
  const r = He(nn * e), s = He(2 * nn * e), a = t * n;
  switch (i) {
    case Kr:
      return { x: a * 0.27 * s, z: -220 * r };
    case Vs:
      return { x: a * 0.24 * r * jn(2 * nn * e), z: 390 * r * s };
    case pr:
      return { x: a * 0.14 * s, z: 159 * s };
    case zr:
      return { x: -a * 0.23 * r, z: 270 * r };
    case kr:
      return { x: a * 0.16 * s, z: -315 * r };
    default:
      return { x: 0, z: 0 };
  }
}
function jm(i, t, e, n) {
  const r = kl(i, e), s = He(nn * r), a = He(2 * nn * r), o = He(nn * Bt(e / 0.29)) ** 2, c = He(nn * Bt((e - 0.02) / 0.91)) ** 2, l = Hl(i, t, r, n), u = i === Vs ? 1.23 * s : i === kr ? 0.92 * a : i === Kr ? -0.44 * a : i === zr ? -0.58 * s : i === pr ? 0.24 * a : 0.078 * a, f = i === kr ? 0.64 * a : i === pr ? 0.15 * He(4 * nn * r) * s : 0.19 * s;
  return {
    ...l,
    u: r,
    bank: t * u,
    y: 88 * o,
    tilt: 0.38 * c + f - 0.08 * o,
    swivel: t * (i === Vs ? 0.36 * a : i === Kr ? 0.32 * s : i === zr ? -0.35 * s : 0.045 * a),
    free: 1 - c,
    pull: -84 * o + (i === kr ? 291 : 105) * s,
    wide: (i === ii ? 33 : i === zr ? 36 : 26) * c - 3 * o
  };
}
function tg(i, t, e, n, r, s, a, o, c, l, u, f, d, p, _) {
  const y = Math.max(0.54, Math.min(1.15, Math.sqrt(s / 1590))), g = a[5];
  function m(h) {
    const v = Hl(i, t, h, s);
    return { x: e * h + v.x, y: n * h, z: r * h + v.z };
  }
  const b = Math.max(4, Math.min(13, Math.round(-n / 670))), T = i === Vs, E = i === zr;
  for (let h = 0; h < b; h++) {
    const v = (h + 0.5) / b, { x, y: A, z: M } = m(v), S = h % 2 ? 1 : -1, R = v * nn * 2 * t, P = y * (716 + 92 * jn(2.5 * h)), O = a[h % 5], D = a[(h + 2) % 5], N = 27 * He(o * 1.13 + h);
    if ((T || i === ii || h % 3 === 1) && (l(O, x, A, M + 54, P * 1.34, P * 0.89, P, nn / 2 + 0.16 * He(R), 0.17 * S, 0.35 * R), l(g, x, A - 68, M + 54, P * 1.26, P * 0.83, P * 0.39, nn / 2 + 0.16 * He(R), 0.17 * S, 0.35 * R)), h % 2 === 0 || i === kr) {
      const F = x - S * P * 0.61;
      u(
        D,
        F,
        A + N,
        M - 362,
        282 * y,
        282 * y,
        255,
        0.37 * jn(R),
        0.32 * S,
        S * (h + o * 0.47)
      );
    }
    for (const F of [-1, 1]) {
      const $ = F === S, U = x + F * P * ($ ? 1.19 : 0.78), z = M + ($ ? -558 : 239), G = E ? -t * 0.43 : i === Kr ? F * 0.37 * jn(R) : 0.1 * F;
      if (!T && ($ || i === pr || i === Kr)) {
        for (let B = -2; B <= 2; B++) {
          const X = y * (189 - 35 * Math.abs(B)) * (1 + 0.055 * c);
          f(
            B === -2 ? O : $ ? a[(h + 3) % 5] : g,
            U + B * 146 * y,
            A + N - 32 * Math.abs(B),
            z + 27 * B,
            X * 1.21,
            X,
            X
          );
        }
        _(D, U, A - 321, z - 69, 155 * y, 338, 155 * y, 0.02, 0, G);
      } else {
        const B = R * 1.68 + (F < 0 ? nn : 0), X = T ? x + P * jn(B) : U, q = T ? M + 0.85 * P * He(B) : z;
        _(D, X, A, q, 105 * y, 241, 105 * y, 0.08, 0, T ? -0.56 * t * He(B) : G), f(g, X, A + 264, q, 81 * y);
      }
      d(O, x + F * P * 1.5, A, M - 1165, 391 * y, 655, 397 * y, 0, 0, G * 0.73);
    }
    for (let F = -2; F <= 2; F++)
      d(
        F === 0 ? g : D,
        x + F * 158 * y,
        A + 65 * Math.abs(F),
        M - 985,
        39 * y,
        109 * y,
        42 * y,
        0,
        0,
        F === 0 ? 0 : Math.sign(F) * 0.89
      );
  }
  if (i === pr) {
    const { x: h, y: v, z: x } = m(0.36);
    u(g, h, v - 264, x - 105, 794 * y, 563 * y, 550, 1.22, 0, o * 0.24), l(a[2], h, v - 282, x, 959 * y, 709 * y, 700, 1.28);
  }
  for (let h = 0; h < 96; h++) {
    const v = h * 0.618034 % 1, { x, y: A, z: M } = m(v), S = h % 2 ? 1 : -1, R = h * 2.39996, P = h % 3 === 1, O = (P ? 0.19 : 0.37) + 0.17 * (1 + jn(R)), D = x + S * s * O, N = M + (P ? 630 : -66) + 238 * He(R), F = 2.3 + 3.8 * (1 + jn(h * 1.39));
    p(
      h % 4 ? g : a[h % 5],
      D,
      A,
      N,
      F,
      68 + 114 * (1 + jn(h * 1.77)),
      F,
      0,
      0,
      E ? -t * 0.18 : 0
    ), h % 2 === 0 && f(a[h % 5], x + 0.68 * (D - x), A, N - 197, 16 + 13 * (1 + He(R)));
  }
}
const { sin: ar, cos: Qc, PI: ti } = Math, An = 16, Bn = 17, Sn = 18, ri = 19, vn = 20, pn = 21, Ns = 22, eg = ["星环超跃", "螺旋糖道", "云端俯冲", "万花棱镜", "逆向升空", "漂移峡谷", "纵深混剪"], wo = (i) => i >= An && i <= pn;
function ng(i, t) {
  return -[5350, 5040, 6100, 4830, -4900, 5840][i - An] * (0.41 + 0.59 * pt((t - 880) / 1270));
}
function Ro(i, t, e) {
  const n = ar(ti * e);
  switch (i) {
    case Bn:
      return { x: t * 495 * n * ar(ti * 2 * e), y: 415 * n * Qc(ti * 2 * e) };
    case Sn:
      return { x: t * 324 * n, y: -1480 * pt(e) + 347 * ar(ti * 2 * e) * n };
    case ri:
      return { x: t * 268 * n, y: 190 * n };
    case vn:
      return { x: t * 244 * n, y: 465 * n };
    case pn:
      return { x: t * 824 * ar(2 * ti * e) * n, y: 296 * n * Qc(ti * 2 * e) };
    default:
      return { x: 0, y: 0 };
  }
}
function Gl(i) {
  const t = Bt((i - 0.055) / 0.9);
  return t * t * (3 - 2 * t);
}
function ig(i, t, e, n) {
  const r = Gl(e), s = ar(ti * r), a = ar(2 * ti * r), { x: o, y: c } = Ro(i, t, r), l = Ro(i, t, Bt(r + 0.105)), u = Bt(s * 2) * Math.min(12e-4, 5.4 / Math.abs(n)), f = (o - l.x) * u, d = (c - l.y) * u, p = i === Bn ? 0.95 * s : i === Sn ? 0.29 * a : i === ri ? -0.66 * s : i === vn ? 0.27 * s : i === pn ? -0.53 * a : 0;
  return {
    x: o,
    y: c,
    u: r,
    bank: p,
    swivel: f,
    tilt: d,
    free: 1 - pt(Math.min(1 - e, e) * 4.9),
    pull: (i === vn ? 144 : -132) * s,
    wide: s * (i === An ? 33 : i === Sn ? 38 : i === ri ? 26 : 29)
  };
}
const { sin: Ce, PI: Ge } = Math, yr = 1, mr = 2, qo = 3, Vl = 4, rs = 5, Ui = 6, gr = 7, Zr = 8, ss = 9, Ni = 10, _r = 11, vr = 12, Sr = 13, ui = 14, mn = 15, Jr = 23, Ks = 24, Zs = 25, Js = 26, rg = [
  "自动运镜",
  "纵深穿越",
  "下落回弹",
  "立体翻转",
  "横向滑行",
  "螺旋升起",
  "反向拉远",
  "绕轨侧拍",
  "天幕翻页",
  "贴地掠过",
  "钟摆换边",
  "S 弯穿梭",
  "四分之一转",
  "双翼开合",
  "高空俯瞰",
  "词间接力",
  ...eg,
  "变焦拉镜",
  "扇页轮转",
  "八字绕行",
  "蓄力甩镜",
  ...lu,
  ...Jm
];
function Wl(i) {
  let t = 101;
  for (const e of i) t = Math.imul(31, t) + e.charCodeAt(0) | 0;
  return t >>> 0;
}
function si(i, t, e, n) {
  const r = [], s = [];
  return (a) => {
    if (!r.length) for (let u = 1; u <= i; u++) r.push(u);
    let o = 0, c = -1 / 0;
    for (const [u, f] of r.entries()) {
      t = Math.imul(t, 1664525) + 1013904223 >>> 0;
      const d = t / 4294967296 + (a?.(f) ?? 0) - (s.includes(f) ? 10 : 0) - (s.length && e(s[0]) === e(f) ? 3 : 0) + (!s.length && e(f) === n ? 2 : 0);
      d > c && (c = d, o = u);
    }
    const l = r.splice(o, 1)[0];
    return s.unshift(l), s.length = Math.min(s.length, Math.max(1, Math.floor(i / 3))), l;
  };
}
const sg = (i) => i === yr || i === Ns || wo(i);
function Hr(i, t) {
  const e = [...new Set(i)], n = si(e.length, t, (r) => r);
  return () => e.length === 0 ? 0 : e.length === 1 ? e[0] : e[n() - 1];
}
const ag = [0, 1, 2, 3, 4, 5, 1, 4, 3, 2, 4, 2, 5, 1, 4, 1];
function og(i, t, e, n = 1, r = !0, s = [], a = !0, o = 1) {
  let c = 0, l = 0, u = 0, f = 0;
  const d = (x) => {
    const A = r ? x : x + 1;
    return A <= mn ? A : A + Ns - mn;
  }, p = (s.length ? s : [e]).filter(
    (x) => x > 0 && (r || !sg(x)) && (a || !(Jc(x) || x === rr))
  ), _ = Hr(
    p.flatMap(
      (x) => x === Ns ? Array.from({ length: pn - An + 1 }, (A, M) => An + M) : x === Ir ? Array.from({ length: Ir - kn }, (A, M) => kn + M) : x === rr ? Array.from({ length: rr - ii }, (A, M) => ii + M) : [x]
    ),
    t ^ 22715
  ), y = p.length === 1 ? p[0] : 0, g = si(mn + (r ? 4 : 3), t, (x) => ag[d(x)] ?? [1, 3, 5, 4][d(x) - Jr]), m = si(pn - An + 1, t ^ 4435921, (x) => x, 1), b = si(Ir - kn, t ^ 746697, (x) => x), T = si(rr - ii, t ^ 499254, (x) => x, 1);
  let E = -5, h = -4, v = -3;
  return Array.from({ length: i.length + 1 }, (x, A) => {
    const M = (i[A + 1]?.timeMs ?? 1 / 0) - (i[A]?.timeMs ?? 0), S = r && A - E >= 2 && (A - h >= 4 || A - h >= 3 && M > 1750), R = p.length > 1 ? _() : y, P = R === rr || !R && a && !S && A - h >= 2 && A - E >= 7 && M >= 1580, O = R === Ir || !R && !S && A - v >= 5 && (M >= 1520 || A - v >= 7), D = P ? ii - 1 + T() : O ? kn - 1 + b() : R === Ns || !R && S ? An - 1 + m() : R || d(
      g(
        ($) => M < 1450 ? [Vl, Ni, Ui, mn, mr].includes(d($)) ? 0.55 : -0.27 : d($) > mn ? 0.54 : 0
      )
    );
    wo(D) && (h = A);
    const N = Wl(t + "|" + A) % 7 < 3 ? 1 : -1, F = { x: c, y: l, z: u, roll: f, route: D, dir: N, deep: wo(D), float: Do(D), drop: Jc(D) };
    if (F.drop) {
      E = A;
      const [$, U, z] = Qm(D, M);
      return c += N * $, l += U * o, u += z, f = 0, F;
    }
    if (F.float) {
      v = A;
      const [$, U, z] = uu(D);
      return c += N * $, l += U, u += z, f = 0.112 * Ce(A * 1.4 + 0.69), F;
    }
    if (F.deep)
      return u += ng(D, M) * n, D === Sn && (l -= 1480), F;
    switch (D) {
      case Jr:
        u -= 463;
        break;
      case Ks:
        c += N * 0.49, l += 491, u -= 176;
        break;
      case Zs:
        c += N * 0.61, u -= 308;
        break;
      case Js:
        c += N * 0.88, l -= 316, u -= 198;
        break;
      case yr:
        u -= 1060;
        break;
      case mr:
        l -= 874, u -= 74;
        break;
      case qo:
        c += N * 0.68, u -= 150;
        break;
      case rs:
        c += N * 0.52, l += 838, u += 296;
        break;
      case Ui:
        u += 723;
        break;
      case gr:
        c += N * 0.49, l -= 114, u -= 295;
        break;
      case Zr:
        l += 756, u -= 112;
        break;
      case ss:
        c += N * 0.68, l -= 435, u -= 483;
        break;
      case Ni:
        c += N * 0.88;
        break;
      case _r:
        l -= 975, u -= 380;
        break;
      case vr:
        c += N * 0.37, l += 550, u -= 128;
        break;
      case Sr:
        u -= 695;
        break;
      case ui:
        c += N * 0.72, l += 236, u += 76;
        break;
      case mn:
        u -= 95;
        break;
      default:
        c += N * 0.93, l += 244 * Ce(A * 1.26), u += 115;
    }
    return Yo(D) || (f = 0.164 * Ce(A * 1.67 + 0.5)), F;
  });
}
const Yo = (i) => [yr, Ui, Sr, mn, Jr].includes(i);
function Qr(i, t, e, n, r) {
  const s = i[t];
  return { ...s, x: s.x * e * n, y: s.y * n, z: s.z * n, roll: s.roll * r };
}
function Xl(i, t, e, n) {
  const r = Ce(Ge * e), s = Ce(2 * Ge * e);
  if (Do(i)) return hu(i, t, e, n);
  switch (i) {
    case Ks:
      return { x: t * 0.104 * n * r, y: -255 * r, z: 163 * r };
    case Zs:
      return { x: -t * 0.156 * n * s, y: 243 * Ce(4 * Ge * e) * r, z: -152 * r };
    case Js:
      return { x: -t * n * 0.174 * s, y: 118 * s, z: 133 * s };
    case rs:
      return { x: t * r * n * 0.135, y: 0, z: -230 * r };
    case mr: {
      const a = Bt((e - 0.28) / 0.72);
      return { x: 0, y: Ce(a * Ge) ** 2 * Ce(Ge * a * 2.6) * 94, z: 0 };
    }
    case Vl:
      return { x: 0, y: r * t * 134, z: 0 };
    case gr:
      return { x: t * n * 0.084 * s, y: 192 * r, z: 256 * r };
    case ss:
      return { x: 0, y: -270 * r, z: -121 * r };
    case Ni:
      return { x: 0, y: -382 * r, z: 150 * r };
    case _r:
      return { x: t * n * 0.176 * s, y: 0, z: -102 * r };
    case vr:
      return { x: t * n * 0.19 * r, y: -163 * r, z: 0 };
    case ui:
      return { x: 0, y: 230 * r, z: 128 * r };
    default:
      return { x: 0, y: 0, z: 0 };
  }
}
function ql(i, t, e, n, r) {
  const s = Math.floor(t), a = t - s, o = Qr(i, s, e, n, r), c = Qr(i, s + 1, e, n, r), { route: l, dir: u } = o;
  if (o.drop) {
    const x = jm(l, u, a, e);
    return {
      x: fn(o.x, c.x, x.u) + x.x,
      y: fn(o.y, c.y, x.u) + x.y,
      z: fn(o.z, c.z, x.u) + x.z,
      roll: fn(o.roll, c.roll, x.u) + r * x.bank,
      swivel: x.swivel,
      tilt: x.tilt,
      free: x.free,
      pull: x.pull,
      focus: 0,
      u: x.u,
      wide: x.wide
    };
  }
  if (o.deep) {
    const x = ig(l, u, a, c.z - o.z);
    return {
      x: o.x + x.x,
      y: o.y + x.y * n,
      z: fn(o.z, c.z, x.u),
      roll: o.roll + r * u * x.bank,
      swivel: x.swivel,
      tilt: x.tilt * n,
      free: x.free,
      pull: x.pull,
      focus: 0,
      u: x.u,
      wide: x.wide
    };
  }
  const f = [gr, _r, ui, vr, Ni, Zr].includes(l), d = o.float ? a * a * (3 - 2 * a) + 0.063 * Ce(2 * Ge * a) * Ce(Ge * a) : f ? a * a * (3 - 2 * a) + 0.105 * Ce(2 * Ge * a) * Ce(Ge * a) : a * a * (3 - 2 * a), p = Ce(Ge * d), _ = Ce(2 * Ge * d), y = Xl(l, u, d, e);
  let g = 0, m = 0, b = 0, T = 180 * p, E = 1, h = 0, v = 0;
  switch (o.float && ({ swivel: g, tilt: m, twist: b, pull: T, wide: v } = fu(l, u, p, _), E = 1 - 0.74 * p), l) {
    case Jr:
      T = 674 * p, v = -15 * p, E = 1 - p, b = 0.136 * _;
      break;
    case Ks:
      m = 0.26 * p, b = 0.62 * p, g = -u * 0.3 * p, T = 316 * p;
      break;
    case Zs:
      g = u * 0.41 * _, m = 0.21 * Ce(4 * Ge * d) * p, b = -0.39 * _, T = 327 * p;
      break;
    case Js:
      g = u * 0.33 * p, b = 0.27 * _, T = 226 * _;
      break;
    case yr:
      E = 1 - pt(Math.min(a, 1 - a) * 3.7), T = 0;
      break;
    case mr:
      m = -0.245 * p, b = 0.048 * p, T = 104 * p;
      break;
    case qo:
      g = u * 0.33 * p, b = 0.145 * p, T = 316 * p;
      break;
    case rs:
      m = 0.14 * p, b = 0.69 * p;
      break;
    case Ui:
      T = 374 * p, E = 1 - p;
      break;
    case gr:
      g = u * 0.89 * p, m = 0.27 * _, b = -0.16 * p, T = 314 * p;
      break;
    case Zr:
      m = 0.45 * p, T = 282 * p, b = 0.06 * _;
      break;
    case ss:
      m = -0.74 * p, g = -0.27 * u * p, T = -118 * p, b = -0.21 * p;
      break;
    case Ni:
      b = 0.52 * _, m = -0.22 * p, T = 262 * p;
      break;
    case _r:
      b = -0.35 * _, g = 0.33 * u * _, T = 146 * p;
      break;
    case vr:
      b = 1.18 * p, T = 292 * p;
      break;
    case Sr:
      g = u * 0.14 * _, T = -166 * p, E = 1 - p;
      break;
    case ui:
      m = 0.97 * p, g = u * 0.28 * _, T = 756 * p, b = 0.19 * p;
      break;
    case mn:
      h = p, E = 1 - p, T = -425 * p, b = -0.12 * _;
      break;
  }
  return {
    x: fn(o.x, c.x, d) + y.x,
    y: fn(o.y, c.y, d) + y.y,
    z: fn(o.z, c.z, d) + y.z,
    roll: fn(o.roll, c.roll, d) + r * u * b,
    swivel: g,
    tilt: m,
    free: E,
    pull: T,
    focus: h,
    wide: v,
    u: d
  };
}
function cg(i, t, e, n, r, s, a) {
  if (e === 0 || !a) return;
  const o = Qr(t, e, n, r, s), c = ql(t, e - 0.17, n, r, s), l = (u, f, d = 0.33) => a * f * Math.tanh(d * u / f);
  i.x += l(o.x - c.x, n * 0.034), i.y += l(o.y - c.y, t[e - 1].drop ? 83 : 35), i.roll += l(o.roll - c.roll, 0.029, 0.27), i.swivel += l(-c.swivel, 0.035, 0.31), i.tilt += l(-c.tilt, 0.031, 0.31), i.pull += l(o.z - c.z - c.pull, 58, 0.36), i.wide += l(-c.wide, 1.05, 0.19);
}
function lg(i, t, e, n) {
  const r = e >= 0, s = i[r ? t : t - 1] ?? i[t], { route: a, dir: o } = s, c = r ? 1 : -1, l = Bt(Math.abs(e)), u = pt((l - 0.05) / 0.81), f = pt((l - 0.4) / 0.51);
  let d = 0, p = 0, _ = 0, y = 0, g = 0, m = 0, b = 1, T = 1 - (r ? f : pt((l - 0.28) / 0.62));
  if (s.drop) {
    const E = kl(a, r ? l : 1 - l), h = pt(r ? E / 0.24 : (1 - E) / 0.32);
    T = 1 - pt(((r ? E : 1 - E) - 0.12) / 0.26), y = c * 0.56 * h, m = c * o * 0.18 * h * n, _ = -119 * h, b = 1 - 0.13 * h;
  }
  if (s.deep && (a === vn ? (T = r ? 1 - pt((l - 0.43) / 0.31) : 1 - pt((l - 0.16) / 0.195), r && (m = -o * 0.31 * u * n)) : T = r ? 1 - pt((l - 0.18) / 0.215) : 1 - pt((l - 0.52) / 0.39)), s.float) {
    const E = a === Po ? -1 : 1;
    y = -c * E * 0.22 * u, g = c * o * 0.34 * u, m = -o * c * (a === Lo ? 0.52 : 0.15) * u * n, p = c * E * 69 * u, _ = -109 * u, T = 1 - pt((l - 0.32) / 0.53), a === cu && r && (T = 1 - pt((l - 0.21) / 0.32), d = -o * 370 * u);
  }
  return a === yr && r && (T = 1 - pt((l - 0.29) / 0.3)), a === qo && (g = c * o * u * 1.63, _ = -160 * u), a === mr && !r && (y = l * 0.54, p = -118 * Ce(l * Ge * 2.8) * Math.min(1, l * 3.6)), a === rs && r && (y = -0.61 * l), a === Ui && (r ? (b = 1 - 0.61 * u, m = -o * u * 0.37 * n, T = 1 - pt((l - 0.29) / 0.39)) : (T = 1 - pt((l - 0.2) / 0.49), _ = -176 * u)), a === gr && (g = -c * o * 0.77 * u, _ = -158 * u), a === Zr && (y = -c * 1.75 * u, p = c * 126 * Ce(u * Ge), _ = -248 * u), a === ss && (y = c * 0.56 * u, m = o * 0.21 * u * n), a === Ni && (m = -c * o * 0.69 * u * n), a === _r && (g = c * o * 0.54 * u), a === vr && (m = -c * o * 0.87 * u * n, y = -c * 0.44 * u), a === Sr && r && (T = 1 - pt((l - 0.36) / 0.36)), a === ui && (y = -0.48 * u, m = o * c * 0.26 * u * n), a === Jr && (_ = -148 * u, b = 1 - 0.4 * u, g = c * o * 0.34 * u, T = 1 - pt((l - 0.28) / 0.44)), a === Ks && (y = c * 0.67 * u, g = -c * o * u, m = c * o * 1.08 * u * n, _ = -194 * u), a === Zs && (g = -c * o * 0.65 * u, y = 0.47 * u), a === Js && (m = c * o * 0.42 * u * n, g = 0.51 * o * u), a === mn && (T = 1 - pt((l - 0.3) / 0.41), _ = -103 * u), { x: d, y: p, z: _, rx: y, ry: g, rz: m, scale: b, opacity: T };
}
const Yl = [
  "自动排版",
  "斜切晨光",
  "方格岛屿",
  "扇面光晕",
  "斜线拼色",
  "流光圆舞",
  "苏打波浪",
  "花瓣放射",
  "节拍彩带",
  "糖片叠影",
  "旋转光束",
  "音阶色柱",
  "拼色方砖",
  "彩虹拱桥",
  "奶油阶梯",
  "双层夹心",
  "聚光主词",
  "珍珠波浪",
  "唱片轨道",
  "丝带交叉",
  "翻糖书签",
  "云朵剧场",
  "果冻分格",
  "星芒折扇",
  "月牙摇篮",
  ...Gs,
  "新系列轮播",
  ...Oa,
  "失重组轮播"
], jc = Yl.length - 1;
function ug(i, t, e, n = [], r = []) {
  if (r.length > 1) {
    const o = Hr(
      r.flatMap(
        (c) => c === Si ? Gs.map((l, u) => ni + u) : c === jc ? Oa.map((l, u) => Ti + u) : [c > Si ? Ti + c - Si - 1 : c - 1]
      ),
      t ^ 29662
    );
    return i.map(() => o());
  }
  if (e === jc) {
    const o = si(Oa.length, t ^ 1517786, (c) => c);
    return i.map(() => Ti + o() - 1);
  }
  if (e > Si) return i.map(() => Ti + e - Si - 1);
  if (e !== 0 && e !== Si) return i.map(() => e - 1);
  const s = si(Gs.length, t ^ 11807347, (o) => o % 4), a = si(ni, t ^ 7972442, (o) => +(o > 12), 1);
  return i.map((o, c) => {
    if (!e && n[c]?.float) return Ti + n[c].route - kn;
    const l = o.text.trim().length;
    return e === Si || c % 5 === 0 || c % 5 === 2 ? ni - 1 + s((u) => Km(u + ni - 1, o.text)) : a(
      (u) => [15, 18, 20, 22].includes(u) ? l >= 6 ? 0.26 : -0.45 : [13, 16, 17, 24].includes(u) && l < 8 ? 0.25 : 0
    ) - 1;
  });
}
function hg(i, t, e) {
  switch (i) {
    case 13:
      return 1 + (t % 3 - 1) * 0.115;
    case 14:
      return t === 0 || t === e ? 1.13 : 0.93;
    case 15:
      return t === Math.floor(e / 2) ? 1.42 : 0.81;
    case 16:
      return 1 + 0.11 * Math.sin(t * 2.24);
    case 17:
      return t === 0 ? 1.29 : 0.96;
    case 19:
      return t === e ? 1.32 : 0.89;
    case 20:
      return t % 2 ? 0.9 : 1.13;
    case 22:
      return t === Math.round(e / 2) ? 1.24 : 0.94;
    default:
      return 1;
  }
}
function fg(i, t, e, n, r, s) {
  const a = t % 2 ? -1 : 1;
  let o = 0, c = 0, l = 0;
  switch (i) {
    case 12:
      o = 0.31 - 0.84 * n * n, c = -3.36 * n / s, l = -119 * n * n;
      break;
    case 13:
      o = -0.54 * n + 0.15 * (r % 3 - 1), l = 64 * (r % 3 - 1);
      break;
    case 14:
      o = 0.16 * Math.cos(Math.PI * n) * a, c = -0.13 * n * a;
      break;
    case 15:
      o = 0.12 * Math.cos(n * Math.PI), l = 92 * (1 - 2 * n * n);
      break;
    case 16:
      o = 0.35 * Math.sin(n * 4.45), c = 3.12 * Math.cos(n * 4.45) / s, l = 95 * Math.cos(n * 4.45);
      break;
    case 17:
      o = 0.58 * n + 0.22 * n * n, c = 0.16 + 0.1 * n, l = 135 * n;
      break;
    case 18:
      o = a * n * 0.54, c = a * 0.17, l = -a * n * 105;
      break;
    case 19:
      o = r % 2 ? -0.13 : 0.13, c = r % 2 ? -0.075 : 0.075, l = r % 2 ? -70 : 70;
      break;
    case 20:
      o = 0.21 * Math.cos(n * 3.5), c = -n * 0.18;
      break;
    case 21:
      o = 0, l = 52 * a;
      break;
    case 22:
      o = 0.47 * Math.abs(n) - 0.24, c = 0.29 * n, l = -88 * Math.abs(n);
      break;
    case 23:
      o = 0.86 * n * n - 0.28, c = 3.44 * n / s, l = 106 * n * n;
      break;
  }
  const u = e > 1 ? 0.48 : 1;
  return { y: o * u, angle: Math.min(0.31, Math.max(-0.31, c)) * u, depth: l };
}
function dg(i) {
  return i;
}
function tl(i, t, e, n) {
  const s = (/^[\x00-\x7f]+$/.test(i) ? "900 " : "500 ") + 192 + "px " + t, a = Wn(1);
  a.font = s;
  const o = Math.max(42, a.measureText(i).width), c = Wn(Math.min(3072, o + 112), 324);
  c.scale(c.canvas.width / (o + 112), 1), c.translate((o + 112) / 2, 324 / 2 - 6), c.textAlign = "center", c.textBaseline = "alphabetic", c.font = s, c.lineJoin = "round";
  const l = c.measureText(i), u = /[a-zA-Z0-9]/.test(i) ? 192 * 0.34 : /[\p{P}]/u.test(i) ? 192 * 0.36 : (l.actualBoundingBoxAscent - l.actualBoundingBoxDescent) / 2, f = (M, S, R = 0, P = 0) => {
    c.lineWidth = S, c.strokeStyle = M, c.strokeText(i, P, u + R);
  }, [, d, p, _, , y, g, m, b] = e, T = (...M) => {
    const S = c.createLinearGradient(-28, -92.16, 16, 97.92);
    return M.forEach((R, P) => S.addColorStop(P / (M.length - 1), R)), S;
  }, E = n === 1 ? m : g;
  c.shadowBlur = 11, c.shadowColor = b + "70", c.shadowOffsetY = 9, f(b, 32, 20, 11), c.shadowColor = "transparent";
  const h = T(y, E, y, b);
  for (let M = 18; M > 0; M -= 3) f(h, 30, M, M * 0.56);
  f(n === 1 ? _ : d, 29, 11, 6), f(E, 29, 7, 4), f(Z, 29), f(T(y, b, y), 18, 1), f(E, 11, 2, 1);
  const v = n === 0, x = v ? T("#ffffff", "#ffffff", Z, p) : T("#ffffff", n === 1 ? _ : d, E, E);
  f(v ? "#ffffff" : Z, 4, -1.5, -1), f(x, 2), c.fillStyle = x, c.fillText(i, 0, u), c.globalCompositeOperation = "source-atop";
  const A = c.createLinearGradient(0, -92, 0, 58);
  return A.addColorStop(0, "#ffffff00"), A.addColorStop(0.26, "#ffffff68"), A.addColorStop(0.28, "#ffffff00"), c.fillStyle = A, c.fillRect(-o / 2 - 40, -98, o + 80, 150), { image: c.canvas, w: o / 192, h: c.canvas.height / 192, pad: 112 / 192 };
}
function pg(i, t, e, n, r, s, a, o, c, l = 0) {
  const u = dg(
    '"Arial Black","华康方圆体W7","Microsoft YaHei","Yu Gothic","Zilux2 Sans SC",sans-serif',
    i.text
  );
  let f = -1, d = -1 / 0;
  const p = Os(i), _ = Zl(p, s, a, o), y = p.map((D, N) => {
    D.onset !== d && (f++, d = D.onset);
    const F = _[N], $ = c && F.repeat ? [1, 0, 2][F.repeat.beat % 3] : c && F.key ? 2 : [2, 0, 1, 0, 0, 2][(f + e) % 6], U = tl(D.text, u, n, $), z = r >= 12 ? 1 : N === 0 ? 1.16 : 1 + 0.085 * Math.cos(N * 2.2 + e);
    return { ...D, ...U, flavor: $, mark: F, word: f, scale: z, space: D.gap ? 0.35 : 0.125, span: U.w * z };
  }), g = r >= 12;
  if (g)
    for (const D of y)
      D.scale = hg(r, D.word, f), D.span = D.w * D.scale, [13, 19, 21].includes(r) && D.time === D.onset && (D.space += 0.18);
  if (c)
    for (const D of y) {
      if (D.mark.repeat) {
        const N = D.mark.repeat;
        D.scale *= 0.89 + 0.22 * N.beat / Math.max(1, N.count - 1);
      } else D.mark.key && (D.scale = Math.min(1.38, D.scale * 1.16));
      (D.mark.key || D.mark.repeat || D.mark.held) && (D.space += D.mark.key ? 0.16 : 0.1), D.span = D.w * D.scale;
    }
  const m = y.slice();
  function b(D) {
    const N = m.map((U) => l === 1 ? [U.text] : Fs(U.text)), F = [];
    for (let U = 0; U < m.length; ) {
      const z = m[U];
      let G = U, B = 0, X = !1;
      for (; G < m.length && m[G].onset === z.onset; )
        B += N[G].length, X ||= N[G].length > 1 && /[\p{Script=Latin}\p{N}]/u.test(m[G].text), G++;
      const q = (e + z.word * 2) % 3, xt = B > 1 && (l === 2 || l === 0 && (X ? q !== 1 : q === 2)), Et = Math.min(o, m[G]?.onset ?? 1 / 0, z.mark.end), J = xt ? Math.min(84, Math.max(0, Et - z.onset) * 0.61 / (B - 1), 540 / (B - 1)) : 0;
      let et = 0;
      for (let gt = U; gt < G; gt++)
        F.push({ step: J, time: z.onset + et * J }), et += N[gt].length;
      U = G;
    }
    const $ = D.glyphs.flatMap((U, z) => {
      const G = m[z], B = N[z], { step: X, time: q } = F[z];
      if (!X) return [{ ...U, letter: !1 }];
      if (B.length === 1) return [{ ...U, time: q, letter: !0 }];
      const xt = B.map((gt) => tl(gt, u, n, G.flavor)), Et = 0.062, J = U.advance / (xt.reduce((gt, Nt) => gt + Nt.w, 0) + Et * (xt.length - 1));
      let et = -0.5 * U.advance;
      return xt.map((gt, Nt) => {
        const it = gt.w * J, _t = et + it * 0.5;
        return et += it + Et * J, {
          ...U,
          letter: !0,
          time: q + X * Nt,
          text: B[Nt],
          image: gt.image,
          advance: it,
          w: (gt.w + gt.pad) * J,
          x: U.x + _t * Math.cos(U.rot),
          y: U.y + _t * Math.sin(U.rot)
        };
      });
    });
    return { ...D, glyphs: $ };
  }
  if (r >= ni && y.length) return b(Zm(y, r, t, !!i.translation));
  const T = [];
  let E = y.reduce((D, N) => D + N.span + N.space, 0);
  const h = t > 1300 ? [7.4, 8.7, 6.5, 5.4, 7.2, 9][e % 6] : t > 800 ? 5.9 : 4.5, v = [14, 17, 18, 19, 21].includes(r) && f > 0 && E >= 4.6, x = [12, 16, 22, 23].includes(r), A = Math.min(
    t < 900 ? 4 : 3,
    Math.max(v ? 2 : 1, Math.ceil(E / (x && t > 1300 ? 9.7 : h)))
  );
  for (let D = 0; D < A && y.length; D++) {
    const N = E / (A - D);
    let F = 0;
    const $ = [];
    for (; y.length; ) {
      const U = y[0], z = U.space + U.span, B = $.at(-1)?.onset !== U.onset;
      let X = z;
      if (B)
        for (let q = 1; q < y.length && y[q].onset === U.onset; q++)
          X += y[q].space + y[q].span;
      if (D < A - 1 && $.length && (B ? F + X * 0.5 > N : F > N * 1.25) && !/^[。，！？」、!?.,]/.test(U.text))
        break;
      $.push(y.shift()), F += z;
    }
    E -= F, T.push($);
  }
  const M = T.map((D) => D.reduce((N, F) => N + F.space + F.span, 0) - D[0].space), S = c && T.some((D) => D.some((N) => N.mark.repeat || N.mark.key)) ? 1.63 : g ? [13, 15, 17, 18, 19].includes(r) ? 1.64 : 1.4 : 1.26, R = Math.min(
    T.length === 1 ? 346 : 259,
    (i.translation ? 510 : 570) / (T.length * S),
    t * (t < 900 ? 0.8 : 0.724) / (Math.max(...M) + 0.52)
  ), P = T.flatMap((D, N) => {
    const F = [0.116, 0.12, -0.053, 0.15, -0.123, 0.075, -0.08, 0, 0.038, 0.12, -0.152, 0.064][e % 12], $ = (g ? [13, 17, 19, 21].includes(r) ? 1.12 : 0.14 : 1) * ((T.length === 1 ? 0.16 : N % 2 === 0 ? -1 : 1) * (r === 17 ? 1 : r === 13 || e % 3 === 1 ? -1 : 1) * Math.min(t * 0.125, (t * 0.784 - M[N] * R) / 2));
    let U = -M[N] / 2;
    return D.map((z, G) => {
      G && (U += z.space);
      const B = (U + z.span / 2) * R + $;
      U += z.span;
      const X = e % 4 === 1 && T.length === 1 ? 0.25 * Math.cos(B * 6 / t) : e % 3 === 2 ? 0.085 - 0.42 * Math.pow(2 * B / t, 2) : 0, q = fg(r, N, T.length, (B - $) * 2 / (M[N] * R), z.word, M[N]), xt = g ? (i.translation ? 46 : 0) + (S * ((T.length - 1) / 2 - N) + q.y) * R : (i.translation ? 46 : 0) + (S * ((T.length - 1) / 2 - N) + X + 0.048 * Math.sin(G * 4 + N) + 0.085 * Math.sin(z.word * 2.7 + e)) * R + F * B;
      return {
        row: N,
        text: z.text,
        mark: z.mark,
        advance: z.span * R,
        word: z.word,
        depth: (g ? q.depth : 0) + (g ? 49 : 88) * Math.sin(z.word * 2.31 + e * 1.21 + 0.5) + 52 * ((T.length - 1) / 2 - N),
        image: z.image,
        time: z.time,
        onset: z.onset,
        end: z.end,
        x: B,
        y: xt + (c && z.mark.repeat ? (z.mark.repeat.beat % 2 ? 1 : -1) * R * (T.length > 1 ? 0.065 : 0.145) : 0),
        rot: g ? q.angle : F + Math.sin(G * 2 + N + e) * 0.033,
        w: (z.w + z.pad) * z.scale * R,
        h: z.h * z.scale * R
      };
    });
  }), O = Math.min(...P.map((D) => D.y - D.h * 0.332));
  return b({ glyphs: P, bottom: O, em: R });
}
function $l(i) {
  const t = Array.from(i.trim()).slice(0, 26).join(""), e = Wn(1);
  e.font = "900 174px " + '"Arial Black","Microsoft YaHei",sans-serif';
  const n = e.measureText(t).width + 48, r = Wn(Math.min(3072, n), 264);
  return r.scale(r.canvas.width / n, 1), r.font = e.font, r.textBaseline = "middle", r.lineJoin = "round", r.strokeStyle = Z, r.lineWidth = 3.1, r.strokeText(t, 24, 139), { image: r.canvas, ratio: n / 264 };
}
function mg(i, t, e) {
  const n = Wn(1), r = "bold 62px " + '"Microsoft YaHei", sans-serif';
  n.font = r;
  const s = n.measureText(i).width + 136, a = Wn(Math.min(3072, s), 122);
  a.scale(a.canvas.width / s, 1), a.beginPath(), a.roundRect(6, 6, s - 12, 110, 55), a.fillStyle = e, a.fill(), a.lineWidth = 3, a.strokeStyle = Z, a.stroke(), a.fillStyle = Z, a.textAlign = "center", a.font = r, a.textBaseline = "middle", a.fillText(i, s / 2, 64);
  const o = Math.min(0.58, t * 0.78 / s);
  return { image: a.canvas, w: s * o, h: 122 * o };
}
const { sin: Re, cos: Cs, PI: Nn } = Math;
function gg() {
  const i = new Oi(1, 1, 10, 12), t = i.getAttribute("position"), e = i.getAttribute("uv");
  t.setUsage(Ur);
  let n = !1;
  function r(s, a, o, c) {
    if (!o && !n) return;
    n = !!o;
    const l = s * 0.0116 + 0.19 * Re(s * 5e-3) - a * 1.52, u = o * Math.min(1.24, c), f = o * (0.087 * Re(l - 0.48) + 0.026 * Re(2 * l - 0.92));
    for (let d = 0; d <= 12; d++) {
      const p = 1 - d / 12, _ = u * (9e-3 + p * p * 0.094) * Re(l - 1.18 * p), y = 1 + f * (0.52 + 2.8 * p * (1 - p)), g = (p - 0.19) / (1 + f) - 0.31;
      for (let m = 0; m <= 10; m++) {
        const b = d * 11 + m, T = e.getX(b) - 0.5;
        t.setXY(b, T * y + _, g + T * T * f * (0.6 - p));
      }
    }
    t.needsUpdate = !0;
  }
  return { geometry: i, wobble: r };
}
function _g(i) {
  const t = { value: new qt(-1, 0) };
  return i.onBeforeCompile = (e) => {
    e.uniforms.candyFlash = t, e.fragmentShader = `uniform vec2 candyFlash;
` + e.fragmentShader.replace(
      "#include <map_fragment>",
      `
 #include <map_fragment>
 float d=abs(vMapUv.x+.21*(vMapUv.y-.5)-candyFlash.x);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.987,.89),candyFlash.y*(1.-smoothstep(.0,.118,d)));
 `
    );
  }, t.value;
}
function vg(i, t, e, n, r, s, a, o = !1) {
  const c = [], l = i.map((E, h) => {
    const { mark: v } = E;
    if (!v.key && !v.held && !v.repeat) return null;
    let A = c.at(-1);
    if (!A || A.row !== E.row || A.mark !== v)
      A = {
        text: E.text,
        lastGlyph: E.time,
        mark: v,
        row: E.row,
        start: v.start,
        end: v.end,
        x: E.x,
        y: E.y,
        span: E.advance,
        power: 0,
        progress: 0
      }, c.push(A);
    else {
      const R = A.x - A.span * 0.5, P = E.x + E.advance * 0.5;
      A.text += E.text, A.lastGlyph = Math.max(E.time, A.lastGlyph), A.x = (R + P) * 0.5, A.y = (A.y + E.y) * 0.5, A.span = P - R;
    }
    const M = _g(E.mesh.material), S = !o && (v.repeat || v.key) ? [0, 1].map((R) => {
      const P = new Se(
        E.mesh.geometry,
        new Ii({
          map: E.mesh.material.map,
          transparent: !0,
          depthTest: !1,
          depthWrite: !1,
          color: r[R ? 7 : 6]
        })
      );
      return P.visible = !1, P.renderOrder = 158 + R + h * 1e-4, e.add(P), P;
    }) : [];
    return { act: A, shine: M, copies: S };
  }), u = o ? [] : c.filter((E) => E.mark.key).slice(0, 6).map((E) => {
    const h = $l(E.text + "  " + E.text + "  " + E.text), v = new Cl(h.image);
    v.colorSpace = ke;
    const x = new Se(
      a,
      new Ii({ map: v, transparent: !0, depthWrite: !1, depthTest: !1 })
    );
    return x.visible = !1, x.renderOrder = 84, e.add(x), { a: E, face: x, ratio: h.ratio };
  }), f = n.make, d = !o && c.length ? Array.from(
    { length: 9 },
    (E, h) => f(e, h === 0 ? "star" : "pearl", h % 2 ? "#fff6dc" : r[7], 248 - h)
  ) : [], p = !o && c.length ? Array.from(
    { length: 12 },
    (E, h) => f(e, h % 3 === 0 ? "star" : "strand", h % 3 === 1 ? "#fffef3" : r[[6, 7, 2][h % 3]], 118 + h)
  ) : [], _ = !o && c.some((E) => E.mark.held) ? [0, 1].map((E) => f(e, "hoop", E ? "#fffef4" : r[7], 133 + E)) : [], y = [...d, ...p, ..._];
  let g = 0;
  function m(E, h, v) {
    for (const z of y) z.visible = !1;
    let x, A = 0;
    for (const z of c) {
      const G = E - z.start, B = z.end - z.start, { held: X, repeat: q } = z.mark;
      z.progress = Bt(G / Math.max(120, B));
      const xt = X ? B : q ? Math.min(435, B) : Math.min(608, Math.max(245, B));
      z.power = h * pt(G / (X ? 320 : q ? 170 : 215)) * (1 - pt((G - xt + 48) / (X ? 282 : q ? 214 : 304))), z.power && ((!x || z.power > x.power) && (x = z), A += z.power);
    }
    for (const { a: z, face: G, ratio: B } of u) {
      const X = Bt((E - z.lastGlyph - 65) / 780), q = Math.min(359, t * 1.85), xt = s % 2 ? 1 : -1;
      G.visible = X > 0 && X < 1 && z.power > 1e-3, G.visible && (G.scale.set(q * B, q * (0.6 + 0.4 * pt(X * 3)), 1), G.position.set(z.x * 0.53 + xt * (0.5 - X) * q * 1.7, z.y > 0 ? -315 : 315, -196), G.rotation.z = xt * 0.156, G.material.opacity = 0.64 * v * Bt(z.power) * pt(X * 4) * (1 - pt((X - 0.51) / 0.49)));
    }
    if (g = Bt(A), !x || v <= 1e-3) return;
    const M = x, S = M.mark, R = E - M.start, P = M.progress, O = Bt(M.power), D = O * v, N = M.span * 0.55 + t * 0.21, F = t * 0.79, $ = s % 2 ? 1 : -1;
    function U(z, G, B, X, q, xt = 1) {
      z.visible = !0;
      const Et = 1 - X / 1292;
      z.position.set(G * Et, B * Et, X), z.scale.setScalar(q * Et), z.material.uniforms.alpha.value = D * xt;
    }
    if (S.key || S.repeat) {
      const z = 1 - (1 - Bt(R / 660)) ** 3;
      p.forEach((G, B) => {
        const X = B * Nn / 6 + 0.26 * z + s, q = 0.85 + 0.61 * z;
        U(
          G,
          M.x + N * q * Cs(X),
          M.y + F * q * Re(X),
          -116 + 68 * Re(X),
          t * (0.109 + 0.071 * Re(z * Nn)) * O,
          1 - 0.41 * z
        ), G.rotation.set(0.5 * Cs(X), 0.3 * Re(X), X - Nn / 2), B % 3 && (G.scale.y *= 1.94);
      });
    }
    if (S.held) {
      const z = R * 37e-4 * $;
      _.forEach((G, B) => {
        U(G, M.x, M.y, -92 - B * 28, 1, 0.82);
        const X = (0.69 + 0.31 * O) * (1 + B * 0.17);
        G.scale.set(1.45 * N * X, 1.56 * F * X, 0.41 * t), G.rotation.set(0.82 + 0.24 * Cs(z), 0.24 * Re(z), 0.24 * Re(z + B * 0.57));
      }), d.forEach((G, B) => {
        const X = z - B * 0.123 * $, q = 158 * Re(X);
        G.renderOrder = q > 0 ? 246 : 146, U(
          G,
          M.x + N * 1.21 * Cs(X),
          M.y + F * 1.04 * Re(X),
          q,
          t * (B === 0 ? 0.188 : 0.076 * (1 - B / 11)),
          1 - B * 0.084
        ), G.rotation.set(0.46 * Re(X), X, X * 2);
      });
    } else if (S.repeat) {
      const z = S.repeat, G = c.find((X) => X.mark.repeat?.group === z.group && X.mark.repeat.beat === z.beat + 1), B = G ? Bt(R / Math.max(1, G.start - M.start)) : P;
      d.forEach((X, q) => {
        const xt = Bt(B - q * 0.042), Et = fn(M.x, G?.x ?? M.x, pt(xt)), J = fn(M.y, G?.y ?? M.y, pt(xt)) + t * (0.71 + 0.47 * Re(xt * Nn));
        U(X, Et, J, 130 * Re(xt * Nn), t * (q === 0 ? 0.205 : 0.064 * (1 - q / 10)), 1 - q * 0.09), X.rotation.set(0.3, xt * Nn, xt * Nn * 1.4);
      });
    }
  }
  function b(E, h, v, x, A) {
    const M = l[E];
    if (!M) return;
    const { act: S, shine: R } = M, { held: P, key: O, repeat: D } = S.mark, N = S.power, F = S.progress, $ = (h.x - S.x) / S.span;
    h.jelly?.wobble(x - S.start, $, A * Bt(N), v.h / Math.max(1, v.w));
    const U = Re(Nn * (2 * F - $ * 0.91)), z = P ? 0.095 * U : D ? 0.175 * Re(Nn * F) : 0.067, G = N * (O ? 0.096 : P ? 0.064 : 0.074);
    v.x += (h.x - S.x) * G, v.y += t * N * z, v.z += N * (O ? 71 : P ? 44 : 58), v.rz += N * (P ? 0.054 * U : D ? 0.084 * (D.beat % 2 ? -1 : 1) : 0.031), v.w *= 1 + G, v.h *= 1 + G + (P ? 0.073 * N * U : 0);
    const B = P ? F * 1.43 - 0.21 : F * 1.44 - 0.22;
    R.set(0.5 + ((B - 0.5) * S.span - (h.x - S.x)) / Math.max(v.w, 1), 0.84 * Bt(N));
  }
  function T(E, h, v) {
    const x = l[E];
    if (!x) return;
    const A = h.mesh;
    x.copies.forEach((M, S) => {
      const R = Bt((v - 38 * S) / 536);
      if (M.visible = A.visible && R > 0 && R < 1 && x.act.power > 1e-3, !M.visible) return;
      const P = (x.act.mark.repeat?.beat ?? 0) % 2 ? -1 : 1;
      M.position.copy(A.position), M.position.x -= t * (S + 1) * 0.14 * R, M.position.y += P * t * (0.24 + S * 0.18) * R, M.position.z -= R * (126 + S * 98), M.rotation.copy(A.rotation), M.rotation.z += P * 0.126 * R, M.scale.copy(A.scale), M.material.opacity = A.material.opacity * Bt(x.act.power) * (1 - pt(R)) * 0.6;
    });
  }
  return {
    animate: m,
    get light() {
      return g;
    },
    focus(E) {
      return su(c, E, s);
    },
    pose: b,
    echo: T,
    dispose() {
      for (const { face: E } of u)
        E.material.map?.dispose(), E.material.dispose();
      for (const E of y) E.material.dispose();
      for (const E of l) E?.copies.forEach((h) => h.material.dispose());
    }
  };
}
const { sin: we, cos: ze, PI: Kl } = Math, Fr = Kl * 2;
function xg() {
  const i = Array.from({ length: 60 }, (t, e) => {
    const n = e * Fr / 60, r = 1 + 0.175 * ze(n * 5);
    return new W(r * we(n), r * ze(n), 0.035 * we(n * 10));
  });
  return new Ys(new Vo(i, !0), 120, 0.054, 10, !0);
}
function Mg(i) {
  const t = new Pi();
  t.renderOrder = 1, t.visible = !1, i.add(t);
  const e = { alpha: { value: 0 }, mist: { value: new ee() }, reach: { value: 1 }, clock: { value: 0 } }, n = new sn({
    transparent: !0,
    uniforms: e,
    depthWrite: !0,
    vertexShader: `
  varying vec3 tint,eye,n;
  varying vec2 tex;
  void main(){
    vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
    mat3 basis=mat3(instanceMatrix);
    vec3 local=normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
    n=normalMatrix*basis*local;
    eye=-p.xyz;
    tex=uv;
    tint=instanceColor;
    gl_Position=projectionMatrix*p;
  }`,
    fragmentShader: `
   varying vec3 tint,eye,n;
   varying vec2 tex;
   uniform vec3 mist;
   uniform float alpha,reach,clock;
   void main(){
     float opacity=alpha*smoothstep(54.,428.,eye.z);
     if(opacity<.002)discard;
     vec3 norm=normalize(n),v=normalize(eye);
     float light=dot(norm,normalize(vec3(-.38,.72,.69)));
     float rim=pow(1.-clamp(dot(norm,v),0.,1.),2.9);
     vec3 color=mix(tint*vec3(.42,.33,.57),tint,smoothstep(-.75,.37,light));
     color=mix(color,vec3(1.,.965,.98),.46*smoothstep(.0,1.,light));
     vec3 r=reflect(-v,norm);
     float glint=smoothstep(.88,.994,dot(r,normalize(vec3(-.43,.76,.52))));
     float edge=.45*smoothstep(.65,.85,-r.y);
     color=mix(color,vec3(1.),min(1.,glint+edge+rim*.75));
     #ifdef RIBBON
     float stripe=cos(6.283185*(tex.y*9.+tex.x-clock*.54));
     float aa=clamp(fwidth(stripe)*.8,.015,.39);
     color=mix(color,vec3(1.,.978,.979),.83*smoothstep(.49-aa,.49+aa,stripe));
     #endif
     float fog=smoothstep(250.,reach,eye.z);
     gl_FragColor=vec4(mix(color,mist,.79*fog),opacity);
     #include <colorspace_fragment>
   }`
  }), r = new We(), s = new ee(), a = [], o = n.clone();
  o.uniforms = e, o.defines = { RIBBON: 1 };
  function c(M, S, R = n) {
    const P = new Dh(M, R, S);
    return P.frustumCulled = !1, P.instanceMatrix.setUsage(Ur), P.setColorAt(0, s), P.instanceColor.setUsage(Ur), P.renderOrder = a.length, a.push(P), t.add(P), (O, D, N, F, $, U = $, z = $, G = 0, B = 0, X = 0) => {
      r.position.set(D, N, F), r.scale.set($, U, z), r.rotation.set(G, B, X), r.updateMatrix(), P.setMatrixAt(P.count, r.matrix), P.setColorAt(P.count++, s.set(O));
    };
  }
  const l = c(new qs(1, 0.068, 12, 72), 28), u = c(xg(), 14), f = c(new li(1, 14, 10), 196), d = c(new Yr(0.5, 1, 4, 10), 110), p = c(new Yr(0.5, 1, 4, 10), 32, o), _ = 14, y = 112, g = Array.from({ length: 6 }, () => {
    const M = new Oi(1, 1, _, y), S = M.getAttribute("position"), R = M.getAttribute("normal");
    return S.setUsage(Ur), R.setUsage(Ur), { position: S, normal: R, draw: c(M, 1, o) };
  }), m = new W(), b = new W(), T = new W(), E = new W(0, 1, 0), h = Array.from({ length: _ + 1 }, (M, S) => [ze(Fr * S / _), we(Fr * S / _)]), v = c(new li(1, 8, 6), 104);
  function x(M, S, R, P, O, D, N, F, $) {
    if (t.visible = (M.deep || M.drop) && R > 0.055 && R < 0.97, !t.visible) return;
    const { route: U, dir: z } = M, G = (S.z - M.z) * P, B = pt((R - 0.055) / 0.233) * (1 - pt((R - 0.685) / 0.282)), X = Math.min(1.1, Math.max(0.58, Math.sqrt($ / 1590)));
    t.position.set(M.x * $ * P, M.y * P, M.z * P), e.alpha.value = B, e.mist.value.set(D[0]), e.reach.value = Math.max(4150, Math.abs(G) * 0.91), e.clock.value = N;
    for (const it of a) it.count = 0;
    const q = "#fffdf6", xt = [O[6], D[7], O[3], D[6], O[7], q];
    if (M.drop) {
      e.alpha.value = pt((R - 0.105) / 0.205) * (1 - pt((R - 0.744) / 0.184)), tg(
        U,
        z,
        (S.x - M.x) * $ * P,
        (S.y - M.y) * P,
        G,
        $,
        xt,
        N,
        F,
        l,
        u,
        f,
        d,
        v,
        p
      ), A();
      return;
    }
    const Et = (U === pn ? 985 : U === Bn ? 811 : 743) * X;
    function J(it) {
      const _t = Ro(U, z, Bt(it));
      return { x: _t.x, y: _t.y * P, z: G * it };
    }
    const et = U === ri ? 8 : U === vn ? 9 : U === An ? 10 : 6;
    for (let it = 0; it < et; it++) {
      const _t = (it + 0.25) / et, { x: vt, y: L, z: It } = J(_t), lt = z * (it * 0.29 + N * 0.18), ft = Et * (1 + 0.095 * ze(lt * 4) + 0.045 * F), ot = xt[it % 5];
      if (U === ri)
        u(ot, vt, L, It, ft, ft, ft, 0, 0, lt), l(q, vt, L, It - 46, ft * 1.254, ft * 1.254, ft * 0.55, 0, 0, lt);
      else if (U === An || U === vn) {
        const zt = U === vn ? 0.23 * we(lt * 2) : 0.08 * ze(lt);
        l(ot, vt, L, It, ft * 1.12, ft, ft, zt, 0.07 * we(lt), lt), l(q, vt, L, It + 106, ft * 1.21, ft * 1.08, ft * 0.45, zt, 0.07 * we(lt), lt);
      } else U === Sn ? l(ot, vt, L, It, ft * 1.37, ft * 1.05, ft, 0.23 * ze(lt), 0, 0.1 * we(lt)) : U === Bn && l(ot, vt, L, It, ft * 1.16, ft * 0.91, ft, 0.29 * we(lt), 0.34 * ze(lt), lt * 2.65);
      if (U !== pn)
        for (let zt = 0; zt < 12; zt++) {
          const St = lt + Fr * zt / 12, Ht = ft * (U === ri ? 1.13 : 0.883);
          f(
            zt % 3 ? q : xt[(zt + it) % 5],
            vt + Ht * ze(St),
            L + Ht * we(St),
            It + 49 * ze(St * 3),
            X * (zt % 3 ? 21 : 58)
          );
        }
    }
    const gt = U === Bn ? 6 : U === An ? 5 : U === Sn || U === pn ? 4 : 3;
    function Nt(it, _t) {
      const vt = J(_t), L = Fr * it / gt + z * (U === Bn ? _t * 8.6 : U === ri ? _t * 3.15 : U === vn ? -_t * 4.4 : 0.38 * we(_t * Kl)) + 0.06 * N, It = Et * (U === Bn ? 0.91 : 1.21);
      return U === pn || U === Sn ? (vt.x += (it % 2 ? 1 : -1) * It * (it < 2 ? 0.57 : 1.1), vt.y += It * (it < 2 ? -0.58 : U === Sn ? -0.69 : 0.67)) : (vt.x += It * ze(L), vt.y += It * we(L)), vt;
    }
    for (let it = 0; it < gt; it++) {
      const { position: _t, normal: vt, draw: L } = g[it], It = X * (U === Bn ? 45 : it % 2 ? 14 : 25);
      let lt = Nt(it, 0), ft = lt;
      for (let ot = 0; ot <= y; ot++) {
        const zt = ot < y ? Nt(it, (ot + 1) / y) : lt;
        m.set(zt.x - ft.x, zt.y - ft.y, zt.z - ft.z).normalize(), b.crossVectors(m, E).normalize(), T.crossVectors(b, m);
        for (let St = 0; St <= _; St++) {
          const [Ht, ne] = h[St], ie = ot * (_ + 1) + St, I = Ht * b.x + ne * T.x, w = Ht * b.y + ne * T.y, Y = Ht * b.z + ne * T.z;
          vt.setXYZ(ie, I, w, Y), _t.setXYZ(ie, lt.x + It * I, lt.y + It * w, lt.z + It * Y);
        }
        ft = lt, lt = zt;
      }
      _t.needsUpdate = !0, vt.needsUpdate = !0, L(xt[it % 5], 0, 0, 0, 1);
    }
    for (let it = 0; it < 38; it++) {
      const _t = (it + 0.5) / 38, { x: vt, y: L, z: It } = J(_t), lt = it % 2 ? 1 : -1, ft = it * 2.399 + z * N * 0.39;
      if (U === pn || U === Sn) {
        const ot = 416 + 315 * (1 + we(it * 1.262)), zt = X * (141 + 52 * ze(it * 2.1)), St = vt + lt * Et * (0.89 + 0.24 * we(it * 3.57)), Ht = L - 963 + ot * 0.47;
        d(xt[it % 5], St, Ht, It, zt, ot, zt, 0.08, 0.06, -lt * 0.19), f(it % 2 ? q : O[2], St + lt * ot * 0.16, Ht + ot * 0.96, It, zt * 0.41), U === pn && d(xt[(it + 1) % 5], St, L + 1064, It, zt, ot * 0.71, zt, 0, 0, -lt * 0.26);
      } else {
        const ot = Et * (1.43 + 0.51 * we(it * 2));
        d(xt[it % 5], vt + ze(ft) * ot, L + we(ft) * ot, It, 109, 244, 105, ft, 0.23, ft);
      }
    }
    for (let it = 0; it < 92; it++) {
      const _t = it * 0.61803399 % 1, { x: vt, y: L, z: It } = J(_t), lt = it * 2.39, ft = Et * (0.67 + 0.37 * (1 + we(it * 4.3))), ot = 3.1 + 2.3 * (1 + we(it * 9.7));
      v(
        it % 4 ? q : xt[it % 5],
        vt + ft * ze(lt),
        L + ft * we(lt),
        It,
        ot,
        ot,
        88 + 137 * (1 + ze(it * 4.5))
      );
    }
    A();
  }
  function A() {
    for (const M of a)
      M.visible = M.count > 0, M.instanceMatrix.needsUpdate = !0, M.instanceColor.needsUpdate = !0;
  }
  return {
    frame: x,
    hide() {
      t.visible = !1;
    },
    dispose() {
      i.remove(t);
      for (const M of a)
        M.geometry.dispose(), M.dispose();
      o.dispose(), n.dispose();
    }
  };
}
function yg(i, t, e) {
  const [, n, r, s, a, o] = e, c = [], l = t / 1600, u = Math.min(1, Math.sqrt(l)), f = (h, v, x, A, M, S, R, P, O, D = {}) => {
    c.push({ shape: h, color: v, x: x * l, y: A, z: M, w: S, h: R, angle: P, delay: O, ...D });
  }, d = (h, v, x, A, M, S, R = {}) => f("circle", h, v, x, A, M * 2 * u, M * 2 * u, 0, S, R), p = (h, v, x, A, M, S, R, P, O, D = 0) => f("arc", h, v, x, A, M * 2 * u, M * 2 * u, R, O, { radius: S * u, sweep: P, spin: D }), _ = (h, v, x, A, M, S, R, P, O = {}) => f("bar", h, v, x, A, M, S, R, P, O), y = (h, v, x, A, M, S) => {
    A.forEach((R, P) => {
      const O = (P - (A.length - 1) / 2) * (S + 14);
      _(
        R,
        h - O * Math.sin(x),
        v + O * Math.cos(x),
        -108 + P,
        M - P * 53,
        S,
        x,
        P * 0.09 + 0.06,
        { radius: S / 2 }
      );
    });
  }, g = [n, r, s, a, Z], { sin: m, cos: b, PI: T } = Math, E = (h, v, x, A, M, S = "solid") => _(v, 0, x, -405 + h, 2450, A, M, -0.045 - h * 0.056, {
    radius: A / 2,
    print: S,
    pitch: 36,
    speed: 21
  });
  switch (i) {
    case 0:
      _(n, 0, -440, -495, 3200, 950, 0.24, -0.08), d(r, -622, 276, -375, 552, -0.17), d(Z, -627, 265, -370, 480, 0.033, { print: "dots", pitch: 28, opacity: 0.85 }), _(s, 707, -403, -290, 1940, 520, 0.92, -0.48), _(Z, 736, -372, -282, 1810, 155, 0.92, 0.215, { print: "stripes", pitch: 24, speed: 18 }), p(Z, -480, 214, -244, 449, 10, 0.12, 0.88, 0.14, 0.13), p(a, 498, -230, -159, 388, 68, -1.36, 0.71, 0.02, -0.33), p(Z, 498, -230, -146, 417, 8, -1.72, 0.61, 0.19, -0.33), y(648, 347, 0.19, [Z, Z, Z], 552, 13);
      break;
    case 1:
      _(Z, -190, -285, -498, 3050, 930, -0.32, -0.02, { print: "grid", pitch: 88, opacity: 0.52 });
      for (let h = 0; h < 4; h++) d(n, -930 + h * 615, -605 + h * 96, -440 + h, 453, -0.09 - h * 0.11);
      d(r, 639, 236, -386, 549, -0.2), p(s, 646, 260, -321, 445, 139, 1.5, 0.83, 0.061, 0.28), d(Z, 734, 135, -231, 295, 0.26, { print: "check", pitch: 52, opacity: 0.54, speed: 27 }), _(a, -609, 290, -188, 1670, 137, 0.64, -0.36, { radius: 68 }), _(Z, -652, 367, -185, 1610, 25, 0.64, -0.52, { radius: 12 }), _(Z, -700, -349, -166, 794, 210, 0.14, 0.07, { print: "dots", pitch: 24 }), y(475, -328, 0.21, [Z, s, Z], 710, 28);
      break;
    case 2:
      d(n, -210, 45, -503, 912, -0.04), d(Z, -206, 45, -460, 838, -0.22, { print: "dots", pitch: 32, opacity: 0.46 });
      for (let h = 0; h < 5; h++)
        p(
          [r, Z, s, a, Z][h],
          -253,
          59,
          -372 + h * 9,
          852 - 86 * h,
          [91, 16, 69, 31, 9][h],
          h * 1.28,
          0.62 + h * 0.045,
          h < 2 ? -0.11 - h * 0.17 : 0.04 + (h - 2) * 0.166,
          h % 2 ? 0.24 : -0.27
        );
      _(s, 664, -351, -241, 740, 834, -0.41, -0.44, { print: "stripes", pitch: 36, speed: 27 }), d(r, 744, -406, -175, 268, 0.04), y(-651, -331, -0.28, [a, Z, a], 580, 20);
      break;
    case 3:
      _(n, 0, 0, -520, 3200, 1070, -0.49, -0.03, { print: "check", pitch: 98, opacity: 0.55, speed: 19 });
      for (let h = 0; h < 5; h++) {
        const v = 0.27 + (h % 2 ? Math.PI : 0);
        _(
          [a, r, Z, r, a][h],
          (-1) ** h * 520,
          (h - 2) * 221,
          -404 + h,
          2380,
          205,
          v,
          h % 2 ? -0.09 - h * 0.08 : 0.03 + h * 0.054,
          { radius: 102 }
        );
      }
      d(s, -612, 312, -295, 300, -0.42), d(Z, -626, 298, -287, 252, 0.245, { print: "stripes", pitch: 27, speed: 18 }), p(o, 700, -297, -213, 340, 25, 0, 0.68, 0.06, -0.46), y(522, 380, 0.27, [Z, o], 800, 16);
      break;
    case 4:
      for (let h = 0; h < 7; h++) {
        const v = 1020 + 280 * Math.sin(h * 3.5);
        _(
          [r, n, s, n, n, a, r][h],
          (h - 3) * 320,
          (h % 2 ? 1 : -1) * (v * 0.5 - 140),
          -456 + h,
          v,
          321,
          Math.PI * (h % 2 ? 0.56 : -0.44),
          h % 2 ? 0.03 + h * 0.046 : -0.02 - h * 0.076,
          { radius: 155 }
        );
      }
      d(Z, 427, 203, -311, 571, 0.31, { print: "dots", pitch: 29, opacity: 0.75 }), p(Z, -612, -349, -228, 382, 80, 0.9, 0.64, 0.01, 0.28), _(a, 579, 48, -186, 1170, 142, 1.23, 0.04, { print: "stripes", pitch: 22, speed: -18 }), y(-577, 364, -0.09, [o, Z], 634, 12);
      break;
    case 5:
      _(n, 493, 201, -528, 2750, 1100, 0.77, -0.04), _(Z, -120, -183, -496, 2600, 1700, 0.77, -0.2, { print: "grid", pitch: 96, opacity: 0.56 }), d(r, -691, -372, -391, 620, -0.18), d(s, 692, 380, -362, 530, -0.25), p(Z, -663, -373, -336, 488, 56, 1.27, 0.79, -0.38, -0.28), p(a, 644, 288, -315, 513, 107, -0.4, 0.77, -0.44, 0.42);
      for (let h = 0; h < 5; h++)
        f("wave", Z, 6, h * 41 - 336, -199 + h, 2380, 119, 0.035, 0.032 + h * 0.071, {
          radius: 10,
          pitch: 553,
          speed: 15
        });
      y(-656, 310, 0.52, [r, Z, r], 540, 31);
      break;
    case 6:
      d(n, -493, -125, -490, 902, -0.08, { print: "rays", pitch: 23, speed: 24 });
      for (let h = 0; h < 3; h++) {
        const v = (1370 - 228 * h) * u;
        f("flower", [a, s, r][h], 545, 200, -410 + 8 * h, v, v, 0.7 * h, -0.08 - h * 0.15, {
          radius: 8,
          spin: h % 2 ? 0.17 : -0.13
        });
      }
      f("flower", Z, 539, 210, -361, 734 * u, 734 * u, 0.27, 0.064, {
        radius: 8,
        print: "dots",
        pitch: 27,
        spin: -0.13
      }), _(r, -304, -392, -222, 1810, 235, 0.21, -0.45, { radius: 115 }), _(Z, -290, -396, -207, 1820, 181, 0.21, 0.16, { print: "steps", pitch: 84, speed: 19 }), p(a, -610, 320, -271, 244, 40, 0.2, 0.72, 0.042, -0.32);
      break;
    case 7:
      _(n, 0, 0, -460, 2400, 1650, 0.36, -0.07, { print: "warp", pitch: 128, speed: 19 });
      for (let h = 0; h < 7; h++) {
        const v = (1440 - 182 * h) * u;
        f(
          "ticket",
          [Z, s, r][h % 3],
          -458,
          92,
          -430 + h,
          v,
          v,
          -0.46 + h * 0.22,
          h < 3 ? -0.15 - h * 0.16 : 0.086 * (h - 3),
          { radius: v * 0.22, spin: 0.096 }
        );
      }
      d(r, 777, -390, -285, 460, -0.4), d(o, 695, -420, -229, 310, 0.089, { print: "dots", pitch: 27, opacity: 0.77 }), y(581, 338, -0.11, [a, Z, s], 970, 53);
      break;
    case 8:
      _(n, 0, 0, -505, 2640, 1360, -0.3, -0.035, { print: "steps", pitch: 130, speed: 33 });
      for (let h = 0; h < 7; h++)
        f(
          "shard",
          [a, r, Z, s, a, Z, r][h],
          (h - 3) * 336,
          Math.sin(h * 1.4) * 265,
          -401 + h,
          672 * l,
          1555,
          -0.42,
          h % 2 ? -0.1 - h * 0.05 : h * 0.067,
          { print: h === 2 ? "stripes" : "solid" }
        );
      _(o, 0, -322, -175, 2380, 43, -0.15, 0.22, { print: "dash", pitch: 73 }), y(-415, 319, 0.18, [Z, r, Z], 940, 15);
      break;
    case 9:
      d(r, 641, -85, -488, 648, -0.06), d(a, -820, 411, -471, 425, -0.16);
      for (let h = 0; h < 10; h++)
        f(
          "wave",
          [s, n, Z, s, a][h % 5],
          0,
          (h - 5) * 134,
          -432 + h,
          2450,
          451,
          0.17,
          h % 2 ? -0.08 - h * 0.047 : h * 0.062,
          { radius: h % 3 ? 82 : 32, pitch: 1240, speed: -17 }
        );
      _(Z, -589, -166, -202, 755, 1210, 0.54, -0.44, { print: "dots", pitch: 27, opacity: 0.75 }), p(o, 525, 276, -185, 253, 25, 0.46, 0.74, 0.19, 0.48);
      break;
    case 10:
      _(n, 0, 0, -494, 2350, 1450, 0.17, -0.08, { print: "grid", pitch: 68, opacity: 0.7 });
      for (let h = 0; h < 15; h++) {
        const v = 550 + 345 * (1 + Math.cos(h * 1.42));
        _(
          [n, r, s, a, Z][h % 5],
          (h - 7) * 146,
          -590 + v * 0.28,
          -450 + h,
          v,
          116 * l,
          1.24,
          -0.055 - h * 0.035,
          { radius: 55, print: h % 4 === 1 ? "stripes" : "solid", pitch: 22, speed: 26 }
        );
      }
      p(r, -401, 322, -320, 428, 118, -1.3, 0.88, 0.02, 0.41), p(Z, -401, 322, -319, 524, 25, 1.3, 0.87, 0.17, 0.35), d(Z, 620, 266, -223, 236, 0.11, { print: "rays", pitch: 18, speed: -65 });
      break;
    case 11:
      for (let h = 0; h < 10; h++) {
        const v = (h % 5 - 2) * 435, x = h < 5 ? 334 : -334;
        _([s, a, r, n][h % 4], v, x, -436 + h, 421 * l, 646, 0, -0.04 - h % 5 * 0.115, { radius: 67 }), p(Z, v, x, -311 + h, 201, 49, 0.5 * Math.PI * h, 0.48, 0.05 + h % 5 * 0.094, 0.175);
      }
      _(Z, 0, 0, -197, 2500, 182, -0.09, 0.17, { print: "dots", pitch: 23 });
      break;
    case 12:
      for (let h = 0; h < 6; h++)
        p(
          [a, Z, s, r, Z, n][h],
          0,
          -528,
          -451 + h,
          1120 - 84 * h,
          h === 1 ? 21 : 79,
          0,
          0.5,
          -0.04 - h * 0.063
        );
      for (let h = 0; h < 8; h++)
        d(h % 3 ? Z : r, (h - 3.5) * 280, -532 + 67 * m(h * 2), -173 + h, 241 + 66 * b(h), 0.045 * h);
      break;
    case 13:
      for (let h = 0; h < 8; h++) {
        const v = (h - 3.5) * 264, x = 166 - 84 * h + 150 * m(h * 0.9);
        _(g[h % 4], v, x - 503, -441 + h, 1390, 253 * l, T / 2, -0.045 * h - 0.02, { radius: 124 * l }), p(Z, v, x + 68, -202 + h, 85, 11, 0, 0.5, 0.072 * h);
      }
      E(0, Z, 367, 204, -0.16, "dots");
      break;
    case 14:
      for (const h of [-1, 1]) {
        E(h + 1, h === 1 ? r : s, h * 481, 496, 0.05), E(h + 2, Z, h * 383, 43, 0.05, "dash");
        for (let v = 0; v < 9; v++)
          d(h === 1 ? n : a, (v - 4) * 252, h * 562 + 13 * v, -280 + v, 158, 0.024 + v * 0.044);
      }
      break;
    case 15:
      d(r, 0, 12, -436, 904, -0.04, { print: "rays", pitch: 15, speed: 8 }), d(s, 0, 0, -412, 563, -0.14), d(Z, 0, 0, -407, 483, -0.28, { opacity: 0.59 });
      for (let h = 0; h < 8; h++)
        p(h % 2 ? Z : a, 0, 0, -218 + h, 580 + h % 2 * 88, 21, h * T / 4, 0.093, 0.062 * h, 0.21);
      break;
    case 16:
      E(0, s, 0, 1600, 0.13, "grid");
      for (let h = 0; h < 7; h++)
        f(
          "wave",
          g[(h + 3) % 5],
          0,
          (h - 3) * 106,
          -345 + h,
          2570,
          498,
          0.07,
          h < 3 ? -0.06 * (h + 1) : 0.071 * h,
          { pitch: 1550, radius: h % 2 ? 34 : 84, speed: 11, print: h === 4 ? "dots" : "solid" }
        );
      for (let h = 0; h < 9; h++)
        d(Z, (h - 4) * 216, 298 + 104 * m(h * 1.2), -149, 18 + 13 * b(h), 0.06 * h);
      break;
    case 17:
      for (const h of [-1, 1]) {
        d(h === 1 ? s : n, 758 * h, 274 * h, -461, 562, -0.035);
        for (let v = 0; v < 6; v++)
          p(
            v % 2 ? Z : r,
            758 * h,
            274 * h,
            -376 + v,
            538 - v * 67,
            v % 2 ? 6 : 37,
            0.65 * v,
            0.84,
            0.061 * v,
            h * (v + 1) * 0.09
          );
        d(a, 758 * h, 274 * h, -222, 123, 0.31);
      }
      E(1, Z, -76, 63, 0.24, "stripes");
      break;
    case 18:
      for (const h of [-1, 1])
        E(h + 1, h > 0 ? r : s, 0, 319, h * 0.39), E(h + 4, Z, h * 171, 36, h * 0.39, "dash"), E(h + 6, h > 0 ? a : n, -h * 235, 81, h * 0.39), f("ticket", Z, h * 518, h * 345, -197, 609 * l, 306, -h * 0.28, 0.22, { radius: 95 });
      break;
    case 19:
      E(0, r, 0, 1800, 0, "check");
      for (let h = 0; h < 6; h++) {
        const v = (h - 2.5) * 345, x = h % 2 ? 1 : -1;
        _(g[h % 4], v, x * 524, -374 + h, 996, 272 * l, T / 2 + 0.08 * x, -0.05 - h * 0.065, {
          radius: 76
        }), f("shard", Z, v + x * 23, x * 163, -219, 120 * u, 164, 0.1, 0.07 * h), d(Z, v, x * 365, -182, 35, 0.11 + 0.063 * h);
      }
      break;
    case 20:
      d(s, 0, 0, -477, 1054, -0.05, { print: "dots", pitch: 39 });
      for (let h = 0; h < 16; h++) {
        const v = T * h / 8;
        d(
          g[(h + 1) % 5],
          1002 * b(v),
          653 * m(v),
          -379 + h,
          239 + 42 * b(5 * v),
          h % 2 ? -0.033 * h : 0.031 * h
        ), h % 2 === 0 && p(Z, 1002 * b(v), 653 * m(v), -190, 167, 9, v + T * 0.6, 0.32, 0.028 * h);
      }
      break;
    case 21:
      for (let h = 0; h < 6; h++) {
        const v = (h % 3 - 1) * 681, x = h < 3 ? 338 : -338;
        _(g[h % 4], v, x, -460 + h, 643 * l, 632, 0.05, -0.06 * h - 0.04, { radius: 154 }), f("ticket", Z, v, x, -288 + h, 582 * l, 570, 0.05, 0.06 * h, { radius: 133 }), d(Z, v - 166, x + 175, -182, 58, 0.12 + h * 0.04, { print: "stripes", pitch: 16 });
      }
      break;
    case 22:
      for (let h = 0; h < 13; h++) {
        const v = T / 2 + (h - 6) * 0.184;
        _(g[h % 5], 865 * b(v), -747 + 865 * m(v), -450 + h, 1470, 186, v, -0.027 * h - 0.035, {
          radius: 89,
          print: h % 4 === 0 ? "stripes" : "solid",
          pitch: 22
        }), d(Z, 1252 * b(v), -747 + 1252 * m(v), -191, 36, h * 0.042);
      }
      p(Z, 0, -747, -201, 1080, 15, 0.22, 0.41, 0.08);
      break;
    case 23:
      for (let h = 0; h < 5; h++)
        p(g[h], 0, 558, -409 + h, 1194 - h * 81, h % 2 ? 26 : 73, T, 0.5, -0.07 * h - 0.03);
      for (let h = 0; h < 8; h++) {
        const v = (h - 3.5) * 242, x = 200 + 207 * (1 + b(h * 1.78));
        _(Z, v, 674 - x / 2, -208, x, 6, T / 2, 0.038 * h), f("diamond", h % 2 ? a : Z, v, 674 - x, -193, 107, 156, 0, 0.11 + 0.053 * h, { spin: 0.13 });
      }
      break;
  }
  if (i >= 24 && i < 40) {
    const h = i === 39 ? Z : a;
    switch (i) {
      case 24:
      case 30:
        for (let v = 0; v < 4; v++)
          _(Z, v % 2 ? 741 : -741, v < 2 ? 405 : -405, -185, 545, 21, 0.19, -0.036 - v * 0.113, {
            print: "dash",
            pitch: 42,
            speed: 31
          });
        break;
      case 26:
      case 37:
        for (let v = 0; v < 18; v++) {
          const x = (v - 8.5) * 98;
          _(v % 2 ? Z : r, x, 412, -192 + v, 38 + 147 * (1 + m(v * 2.6)), 19, T / 2, 0.025 * v, {
            radius: 9
          });
        }
        break;
      case 27:
      case 34:
      case 36:
        for (let v = 0; v < 3; v++)
          f("wave", Z, 0, v * 24 - 443, -184 + v, 2600, 106, 0.017, v * 0.065 + 0.06, {
            radius: 10,
            pitch: 417,
            speed: 18
          });
        break;
      case 28:
        for (let v = 0; v < 3; v++) p(Z, -695, 17, -168, 481 + 41 * v, 9, 1.4 * v, 0.31, 0.038 * v, 0.44);
        break;
      case 32:
      case 39:
        for (let v = 0; v < 7; v++)
          _(
            Z,
            648 * m(v * 1.33),
            v % 2 ? 404 : -352,
            -160 + v,
            324 + v * 55,
            12,
            i === 32 ? 0.26 : 0.41,
            0.055 * v,
            { print: "dash", pitch: 94, speed: 135 }
          );
        break;
      case 35:
        for (const v of [-1, 1])
          for (let x = 0; x < 3; x++)
            _(Z, v * (583 + x * 83), -364, -155 + x, 1142, 8, v * 0.92, 0.044 * x);
        break;
    }
    for (let v = 0; v < 12; v++) {
      const x = v * T / 6 + i * 0.51, A = (v % 3 ? 47 : 94) * u;
      f("diamond", v % 3 ? Z : h, 690 * b(x), 423 * m(x), 45 + v, A, A, x, 0.045 * v, {
        spin: v % 2 ? 0.39 : -0.3
      });
    }
  }
  if (i >= 40) {
    const [h, v] = e.slice(6, 8);
    switch (i) {
      case 40:
        _(n, 0, 646, -527, 3300, 1140, 0.29, -0.02);
        for (let x = 0; x < 6; x++) {
          const A = -1040 + 409 * x, M = -537 + 145 * b(1.67 * x) + x * 25;
          d(g[x % 4], A, M, -420 + x, 412, -0.04 - 0.044 * x), p(Z, A, M, -370 + x, 372, 9, 0.24, 0.43, 0.033 * x), _(Z, A, 350 + x * 55, -295 + x, 641, 26, 0.29, 0.055 * x, { print: "dash", pitch: 101, speed: 22 });
        }
        for (let x = 0; x < 5; x++) {
          const A = 357 + x * 153;
          _(x % 2 ? Z : r, A, 390 + x * 55, -294 + x, 385, 104, 0.29, -0.06 * x - 0.08, { radius: 52 });
        }
        break;
      case 41:
        d(v, -366, 230, -602, 695, -0.03, { opacity: 0.65 }), d(n, -234, 292, -591, 656, -0.07), d(Z, -242, 298, -580, 618, -0.13, { print: "dots", pitch: 43 });
        for (let x = 0; x < 5; x++)
          p(
            [s, Z, a, Z, h][x],
            -88,
            638,
            -333 + x,
            990 + x * 48,
            x % 2 ? 12 : 39,
            3.33,
            0.49,
            -0.037 * (x + 1)
          );
        d(r, 757, 354, -188, 213, 0.041), p(Z, 737, 353, -185, 257, 8, -0.43, 0.81, 0.09, 0.12);
        break;
      case 42:
        for (const x of [-1, 1]) {
          for (let A = 0; A < 4; A++)
            _(
              [a, Z, r, s][A],
              x * 819,
              x * (462 + A * 75),
              -448 + A,
              1960,
              487,
              -0.46 + A * 0.114,
              -0.039 * (A + 1),
              { radius: 138 }
            );
          _(Z, x * 630, x * 404, -305, 1486, 184, -0.25, 0.01, {
            print: "stripes",
            pitch: 45,
            radius: 92,
            speed: 13
          });
          for (let A = 0; A < 4; A++)
            _(
              A % 2 ? Z : v,
              x * (847 - A * 105),
              -x * (50 + A * 96),
              -155 + A,
              419 - A * 51,
              15,
              -0.25,
              0.08 * A,
              { radius: 8 }
            );
        }
        break;
      case 43:
        for (const x of [-1, 1]) {
          const A = 676 * x, M = -286 * x;
          d(x > 0 ? v : h, A, M, -451, 523, -0.04), d(x > 0 ? s : a, A, M, -442, 476, -0.12), d(Z, A, M, -424, 430, -0.194, { print: "grid", pitch: 47 });
          for (let S = 0; S < 3; S++)
            p(Z, A, M, -304 + S, 567 + 56 * S, S ? 6 : 19, x * 1.28 + S * 0.5, 0.56, S * 0.06, x * 0.111);
          _(Z, 0, x * 388, -207, 1764, 14, -x * 0.176, 0.126, {
            print: "dash",
            pitch: 82,
            speed: x * 38
          });
        }
        break;
      case 44:
        for (const x of [-1, 1]) {
          _(x === 1 ? r : s, 0, x * 735, -539, 3320, 717, 0.09 * x, -0.03);
          for (let A = 0; A < 5; A++) {
            const M = [118, 26, 65, 15, 8][A];
            f(
              "wave",
              [x > 0 ? a : n, Z, x > 0 ? h : v, Z, Z][A],
              0,
              x * (495 - A * 59),
              -451 + A,
              2920,
              227 + M * 2,
              0.081 * x,
              -0.04 - A * 0.064,
              { radius: M, pitch: 1664, speed: x * 3.1 }
            );
          }
        }
        break;
      case 45:
        for (let x = 0; x < 5; x++) {
          const A = 1032 - x * 143;
          d([v, r, Z, a, n][x], 0, 12, -614 + x, A, -0.038 * (x + 1)), p(Z, 0, 12, -595 + x, A - 39, 11, x * 1.8, 0.63, x * 0.042, x % 2 ? 0.13 : -0.15);
        }
        d(Z, 0, 12, -498, 459, 0.01, { print: "rays", pitch: 41 });
        for (let x = 0; x < 12; x++) {
          const A = T * x / 6;
          _(Z, 669 * b(A), 525 * m(A), -168 + x, 229, 16, A, x * 0.031, { radius: 8 });
        }
        break;
    }
    for (let x = 0; x < 12; x++) {
      const A = x * T / 6 + i * 0.8, M = (x % 3 === 0 ? 85 : 42) * u;
      f("diamond", x % 4 ? Z : h, 704 * b(A), 411 * m(A), 7 + x, M, M, A, 0.04 * x, {
        spin: x % 2 ? 0.22 : -0.23
      });
    }
  }
  return c.map((h) => ({ ...h, opacity: (h.opacity ?? 1) * (h.print?.length ? 0.53 : h.z < -300 ? 0.68 : 0.78) }));
}
function Fn(i, t, e) {
  const n = t * Math.min(e, 1 - e), r = (s) => {
    const a = (s + (i + 720) % 360 / 30) % 12;
    return Math.round(255 * (e - n * Math.max(-1, Math.min(a - 3, 9 - a, 1)))).toString(16).padStart(2, "0");
  };
  return "#" + r(0) + r(8) + r(4);
}
function Sg(i) {
  const t = parseInt(i.slice(1), 16), e = t >> 16, n = t >> 8 & 255, r = t & 255, s = Math.max(e, n, r), a = s - Math.min(e, n, r);
  return { hue: ((a ? 60 * (s === e ? (n - r) / a : s === n ? 2 + (r - e) / a : 4 + (e - n) / a) : 0) + 360) % 360, range: a };
}
function Eg(i, t, e, n) {
  const r = [
    [342, 22, 198, 266],
    [188, 221, 340, 263],
    [264, 313, 182, 215],
    [32, 352, 163, 322],
    [326, 280, 30, 206],
    [213, 171, 312, 254]
  ];
  let [s, a, o, c] = r[t >= 0 && t < 4 ? t : i % r.length], l = 0.73;
  if (t === 4) {
    const f = e ? [e.dominant, ...e.palette].map(Sg) : [], d = f.find((g) => g.range > 23), p = d?.hue ?? (n >>> 0) % 360, y = f.map((g) => ({ d: (g.hue - p + 540) % 360 - 180, r: g.range })).find((g) => g.r > 20 && Math.abs(g.d) > 14 && Math.abs(g.d) < 50)?.d ?? 32;
    s = p + [0, 9, -8, 5, -12, 3][i % 6], a = s + y, o = s - y * 0.89, c = s + y * 0.56, l = d?.range ? Math.min(0.76, 0.52 + d.range / 820) : 0.48;
  }
  const u = t === 4 ? s - 19 : c;
  return [
    Fn(s, l, 0.895),
    Fn(s, l, 0.772),
    Fn(a, l + 0.03, 0.827),
    Fn(o, l - 0.06, 0.797),
    Fn(c, l - 0.13, 0.712),
    Fn(u, 0.38, 0.455),
    Fn(s, l, 0.562),
    Fn(t === 4 ? a : c, l - 0.04, 0.596),
    Fn(u, 0.37, 0.315)
  ];
}
function bg(i, t = !1) {
  const e = i[0].index !== null, n = new Set(Object.keys(i[0].attributes)), r = new Set(Object.keys(i[0].morphAttributes)), s = {}, a = {}, o = i[0].morphTargetsRelative, c = new an();
  let l = 0;
  for (let u = 0; u < i.length; ++u) {
    const f = i[u];
    let d = 0;
    if (e !== (f.index !== null))
      return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + u + ". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."), null;
    for (const p in f.attributes) {
      if (!n.has(p))
        return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + u + '. All geometries must have compatible attributes; make sure "' + p + '" attribute exists among all geometries, or in none of them.'), null;
      s[p] === void 0 && (s[p] = []), s[p].push(f.attributes[p]), d++;
    }
    if (d !== n.size)
      return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + u + ". Make sure all geometries have the same number of attributes."), null;
    if (o !== f.morphTargetsRelative)
      return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + u + ". .morphTargetsRelative must be consistent throughout all geometries."), null;
    for (const p in f.morphAttributes) {
      if (!r.has(p))
        return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + u + ".  .morphAttributes must be consistent throughout all geometries."), null;
      a[p] === void 0 && (a[p] = []), a[p].push(f.morphAttributes[p]);
    }
    if (t) {
      let p;
      if (e)
        p = f.index.count;
      else if (f.attributes.position !== void 0)
        p = f.attributes.position.count;
      else
        return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + u + ". The geometry must have either an index or a position attribute"), null;
      c.addGroup(l, p, u), l += p;
    }
  }
  if (e) {
    let u = 0;
    const f = [];
    for (let d = 0; d < i.length; ++d) {
      const p = i[d].index;
      for (let _ = 0; _ < p.count; ++_)
        f.push(p.getX(_) + u);
      u += i[d].attributes.position.count;
    }
    c.setIndex(f);
  }
  for (const u in s) {
    const f = el(s[u]);
    if (!f)
      return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + u + " attribute."), null;
    c.setAttribute(u, f);
  }
  for (const u in a) {
    const f = a[u][0].length;
    if (f === 0) break;
    c.morphAttributes = c.morphAttributes || {}, c.morphAttributes[u] = [];
    for (let d = 0; d < f; ++d) {
      const p = [];
      for (let y = 0; y < a[u].length; ++y)
        p.push(a[u][y][d]);
      const _ = el(p);
      if (!_)
        return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + u + " morphAttribute."), null;
      c.morphAttributes[u].push(_);
    }
  }
  return c;
}
function el(i) {
  let t, e, n, r = -1, s = 0;
  for (let l = 0; l < i.length; ++l) {
    const u = i[l];
    if (t === void 0 && (t = u.array.constructor), t !== u.array.constructor)
      return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."), null;
    if (e === void 0 && (e = u.itemSize), e !== u.itemSize)
      return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."), null;
    if (n === void 0 && (n = u.normalized), n !== u.normalized)
      return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."), null;
    if (r === -1 && (r = u.gpuType), r !== u.gpuType)
      return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."), null;
    s += u.count * e;
  }
  const a = new t(s), o = new rn(a, e, n);
  let c = 0;
  for (let l = 0; l < i.length; ++l) {
    const u = i[l];
    if (u.isInterleavedBufferAttribute) {
      const f = c / e;
      for (let d = 0, p = u.count; d < p; d++)
        for (let _ = 0; _ < e; _++) {
          const y = u.getComponent(d, _);
          o.setComponent(d + f, _, y);
        }
    } else
      a.set(u.array, c);
    c += u.count * e;
  }
  return r !== void 0 && (o.gpuType = r), o;
}
const { sin: me, cos: ve, PI: tn } = Math;
function Tg() {
  const i = new li(1, 60, 24), t = i.attributes.position;
  for (let e = 0; e < t.count; e++) {
    const n = t.getX(e), r = t.getY(e), s = t.getZ(e), a = 0.8 + 0.207 * Math.cos(5 * Math.atan2(n, r)) * (1 - s * s);
    t.setXYZ(e, n * a, r * a, s * 0.42);
  }
  return i.computeVertexNormals(), i;
}
function nl(i) {
  const t = Array.from({ length: 65 }, (r, s) => {
    const a = s / 64, o = a * tn * (i ? 3.4 : 2.23);
    return i ? new W(2 * a - 1, 0.224 * me(o), 0.22 * ve(o)) : new W(0.78 * ve(o), 0.78 * me(o), 0.9 * (a - 0.5));
  }), e = i ? 0.082 : 0.119, n = (r) => new li(e, 16, 12).translate(r.x, r.y, r.z);
  return bg([
    new Ys(new Vo(t), 92, e, 16, !1),
    n(t[0]),
    n(t[64])
  ]);
}
function Ag() {
  const i = {
    bubble: new li(1, 48, 32),
    pearl: new li(1, 32, 20),
    hoop: new qs(0.804, 0.196, 20, 68),
    coil: nl(!1),
    curl: nl(!0),
    star: Tg(),
    strand: new Yr(0.34, 1.32, 8, 16)
  };
  function t(e, n, r, s) {
    const a = new sn({
      defines: n === "bubble" ? { SOAP: 1 } : {},
      uniforms: { sugar: { value: new ee(r) }, alpha: { value: 1 } },
      transparent: !0,
      vertexShader: `varying vec3 norm,eye;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    norm=normalMatrix*normal;eye=-p.xyz;
    gl_Position=projectionMatrix*p;
   }`,
      fragmentShader: `varying vec3 norm,eye;
   uniform vec3 sugar;
   uniform float alpha;
   void main(){
    vec3 n=normalize(norm),v=normalize(eye);
    float rim=pow(1.-clamp(dot(n,v),0.,1.),2.1);
    float diffuse=dot(n,normalize(vec3(-.4,.8,.63)));
    vec3 base=mix(sugar*vec3(.50,.36,.62),sugar,smoothstep(-.76,.37,diffuse));
    base=mix(base,vec3(1.,.966,.953),.49*smoothstep(.12,1.,diffuse));
    vec3 r=reflect(-v,n);
    float stripe=smoothstep(.902,.984,dot(r,normalize(vec3(-.52,.63,.61))));
    float shine=smoothstep(.965,.99,dot(r,normalize(vec3(-.20,.79,.58))));
    float reflection=.48*smoothstep(.518,.74,-r.y);
    vec3 lit=mix(base,vec3(1.,.911,1.),min(1.,rim*.8+reflection));
    lit=mix(lit,vec3(1.),min(1.,stripe+shine));
    #ifdef SOAP
    // Thin-film colour shifts with the viewing angle. Two elongated
    // reflections distinguish the shell from the opaque sugar beads.
    float grazing=1.-clamp(dot(n,v),0.,1.);
    vec3 film=.68+.32*cos(vec3(0.,2.1,4.2)+grazing*8.+n.y*2.);
    float light=smoothstep(.91,.999,dot(normalize(vec3(n.x,n.y*.64,n.z)),normalize(vec3(-.55,.46,.69))));
    float arc=(1.-smoothstep(.025,.075,abs(grazing-.43)))*smoothstep(.32,.7,-n.y);
    float edge=smoothstep(.53,.94,grazing);
    vec3 shell=mix(mix(sugar,film,.59),vec3(1.),clamp(light*2.+edge+arc,0.,1.));
    gl_FragColor=vec4(shell,alpha*clamp(.09+.49*grazing+edge+light+.87*arc,0.,.92));
    #else
    gl_FragColor=vec4(lit,alpha);
    #endif
    #include <colorspace_fragment>
   }`
    }), o = new Se(i[n], a);
    return o.renderOrder = s, e.add(o), o;
  }
  return {
    make: t,
    dispose() {
      Object.values(i).forEach((e) => e.dispose());
    }
  };
}
function wg(i, t, e, n, r) {
  const s = Array.from(
    { length: 5 },
    (a, o) => i.make(t, o ? "pearl" : "star", o % 2 ? "#fffaf1" : n[6], 188 - o)
  );
  for (const a of s) a.material.depthWrite = !1;
  return {
    update(a, o) {
      s.forEach((c, l) => {
        const u = o > 1e-3 ? e.tip(a - l * 29) : null;
        if (c.visible = !!u && u.alpha > 5e-3, !u || !c.visible) return;
        const f = 1 - u.z / 1292;
        c.position.set(u.x * f, u.y * f, u.z), c.rotation.set(0.21 * Math.sin(a * 6e-3), 0.32 * u.jump, a * 28e-4 + u.jump);
        const d = Math.max(10, Math.min(32, r * 0.142));
        c.scale.setScalar(f * d * (l ? 0.47 - 0.068 * l : 1 + 0.19 * u.jump)), c.material.uniforms.alpha.value = o * u.alpha * (l ? (0.9 - 0.14 * l) * (0.15 + 0.85 * u.jump) : 1);
      });
    },
    dispose() {
      for (const a of s) a.material.dispose();
    }
  };
}
function Rg(i, t, e, n, r, s, a) {
  const { make: o } = i, c = n % 2 ? 1 : -1, l = Math.min(1, Math.sqrt(r / 1480)), u = Array.from({ length: a >= 24 ? 10 : 14 }, (m, b) => {
    const T = b > 2 && b % 3 === 1, E = ["coil", "hoop", "curl", "star"], h = b < 3 ? E[(n + b + a) % 4] : b % 5 === 0 ? "star" : b % 4 === 0 ? "strand" : "pearl", v = o(t, h, s[[6, 7, 2, 3, 1][(n + b) % 5]], T ? 242 : 63 + b), x = b * 2.4 + n * 1.42 + a * 0.24, A = [
      [
        [0.423, 291],
        [-0.426, -236],
        [0.255, -433]
      ],
      [
        [-0.37, -330],
        [0.39, -262],
        [-0.25, 404]
      ],
      [
        [0.43, 0],
        [-0.4, 120],
        [0.09, 436]
      ],
      [
        [-0.415, 300],
        [0.318, 367],
        [0.15, -422]
      ]
    ][a % 4], M = b < 3 ? A[b][0] * r * c : r * 0.462 * ve(x), S = b < 3 ? A[b][1] * c : 444 * me(x), R = T ? 196 + b * 7 : b < 3 ? -132 + b * 49 : -180 + 22 * b, P = (b < 3 ? [278, 198, 147][b] : 23 + 23 * (1 + ve(x * 3.1))) * l * (a >= 24 ? 0.71 : 1);
    return { mesh: v, x: M, y: S, z: R, r: P, angle: x };
  }), f = Array.from(
    { length: a >= Ti ? 8 : 0 },
    (m, b) => o(t, "bubble", s[1 + b % 4], b % 3 === 0 ? 245 : 74 + b)
  ), d = Array.from(
    { length: 17 },
    (m, b) => o(
      e,
      b < 3 ? "hoop" : b % 4 === 0 ? "star" : "pearl",
      b === 1 ? "#fffafa" : s[[6, 7, 2, 3][b % 4]],
      105 + b
    )
  ), p = Array.from({ length: 4 }, () => [
    o(t, "star", s[7], 252),
    o(t, "pearl", "#fff7de", 253),
    o(t, "hoop", s[6], 142)
  ]);
  function _(m, b, T, E, h, v, x, A, M, S) {
    f.forEach((R, P) => {
      const O = E * (0.46 + 0.06 * (P % 3)) + P * 2.39 + n, D = P * tn * 0.25 + a * 1.6, N = pt((m - 0.056 * P) / 0.48) * (1 - pt((T - 0.028 * P) / 0.66));
      if (R.visible = N > 1e-3, !R.visible) return;
      const F = (P % 3 === 0 ? 201 : -203) + S * 85 * ve(O), $ = 1 - F / 1292, U = r * (0.431 * ve(D) + S * 0.031 * me(O)), z = 392 * me(D) + S * 68 * ve(O * 0.92), G = A * Math.exp(-((U - v) ** 2 + (z - x) ** 2) / 279e3);
      R.position.set(U * $, (z + G * 47) * $, F);
      const B = l * $ * N * ([122, 49, 79, 48, 146, 39, 81, 61][P] + G * 12);
      R.scale.setScalar(B), R.material.uniforms.alpha.value = N * M;
    }), u.forEach(({ mesh: R, x: P, y: O, z: D, r: N, angle: F }, $) => {
      const U = $ < 3 ? Bt((m - 0.17 - 0.13 * $) / 0.56) : Bt((b - 0.042 * ($ - 3)) / 0.32), z = pt((T - 0.04 * ($ % 5)) / 0.68);
      if (R.visible = U > 0 && z < 1, !R.visible) return;
      const G = $r(U, 0.9), B = me(E * 0.93 + F), X = A * Math.exp(-((P - v) ** 2 + (O - x) ** 2) / 46e4), q = 1 + X * 0.25 + h * 0.044;
      R.position.set(
        P * (1 + 0.32 * (1 - G) + z * 0.42) + 24 * B,
        O * (1 + 0.24 * (1 - G)) + 23 * ve(F + E) + X * 36,
        D + B * 49 + X * 126
      ), S && (R.position.x += S * r * 0.038 * ve(F + E * 0.67), R.position.y += S * 83 * me(F + E * 0.69), R.position.z += S * 98 * me(F + E * 0.55)), R.rotation.set(
        0.48 * B + 0.55,
        0.66 * ve(E * 0.72 + F) + 0.31 + 2 * (1 - G),
        F + E * ($ % 2 ? -0.23 : 0.34) + z * 1.6 + X * 0.53
      ), R.scale.setScalar(Math.max(0.01, N * G * (1 - z) * q)), R.material.uniforms.alpha.value = M;
    }), p.forEach((R) => R.forEach((P) => P.visible = !1));
  }
  function y(m, b, T, E, h, v, x, A) {
    const [M, S, R] = p[m], P = (n + A) % 2 ? 1 : -1;
    M.material.uniforms.sugar.value.set(s[P === 1 ? 6 : 7]), R.material.uniforms.sugar.value.set(s[P === 1 ? 7 : 6]);
    const O = v * tn, D = pt(v), N = me(O), F = Math.max(h * 0.64, E * 0.55);
    for (const [$, U] of [M, S].entries()) {
      const z = D - 0.13 * $, G = h * ($ ? 0.079 : 0.189) * $r(Bt(v * 2.8)) * (1 - pt((v - 0.55) / 0.45));
      U.visible = G > 0.1;
      const B = 100 + 52 * N, X = 1 - B / 1292;
      U.position.set((b + F * (2 * z - 1)) * X, (T + P * h * (0.65 + 0.24 * me(z * tn))) * X, B), U.rotation.set(me(O * 2) * 0.7, ve(O) * 0.5, P * (z * 2.7 - 0.4)), U.scale.setScalar(G), U.material.uniforms.alpha.value = x;
    }
    R.visible = !0, R.position.set(b, T, -41 - 56 * D), R.rotation.set(P * (0.94 - 0.54 * N), 0.46 * ve(O), P * (0.24 - 0.43 * D)), R.scale.set(F * (0.68 + 0.94 * D), h * (0.58 + 0.73 * D), h * 0.55), R.material.uniforms.alpha.value = x * 0.74 * (1 - pt(v));
  }
  function g(m, b, T, E, h, v) {
    const x = Yo(m), A = m === ui || m === gr;
    d.forEach((M, S) => {
      const R = S < 3, P = R ? 0.24 + S * 0.25 : (S - 3) / 14, O = S * 2.4 + b * 1.53, D = me(tn * Bt((b - 0.025 - P * 0.083) / 0.846)), N = x ? 322 + 136 * (S % 3) : 150 + 150 * (S % 3), F = Xl(m, h, P, r);
      let $ = T * (P - 0.5), U = R ? 132 : N * me(O), z = E * (P - 0.5), G = R ? 1.02 : O, B = 0.35 * me(O), X = O, q = R ? 139 : 20 + S % 5 * 11;
      if (Do(m)) {
        const xt = O * 0.68 + h * b * 0.64;
        U = (R ? 238 : 192 + S % 4 * 66) * ve(xt), z += 131 * me(xt), R && (q = [102, 179, 129][S], G = 0.47 + 0.54 * me(xt), B = 0.81 * ve(xt), X = 0.36 * xt);
      } else if (x)
        $ = R ? 0 : N * ve(O), U = R ? 0 : N * me(O), R && (q = Math.min(r * 0.46, 630), G = 0.19 * ve(O)), m === Ui && (X = -O, q *= 1.38 - 0.72 * b, B *= 1.8), m === Sr && ($ = (S % 2 ? 1 : -1) * (R ? r * 0.36 * b : r * (0.09 + 0.31 * b)), U = R ? 0 : (P - 0.5) * 976, B = 1.14, q *= 0.75), m === mn && (q *= 0.52, $ += r * 0.14 * me(2 * tn * P), U += 132 * ve(2 * tn * P));
      else if (m === mr || m === rs) U = R ? 88 * ve(P * tn) : U;
      else if (A) {
        const xt = (R ? S / 3 : P) * tn * 2 + h * b * 2.55;
        $ = ve(xt) * r * 0.43, U = me(xt) * 370, z = me(xt) * 318, R && (q = 236, G = m === ui ? 0.33 : 1.21);
      } else m === Ni || m === _r || m === vr ? (U = R ? 0 : 83 * me(P * tn * 4), X = h * tn * P, G = R ? 0.45 : G) : m === Zr ? (U = (S % 2 ? 1 : -1) * (R ? 263 : 421), B = 1.16, G = 0.1) : m === ss && (U = -173 + 68 * ve(P * tn * 4), z += S % 2 ? 145 : -145, G = 1.31);
      $ += F.x * ve(v) + F.y * me(v), U += F.y * ve(v) - F.x * me(v), M.visible = D > 0.01, M.scale.setScalar(q * (R ? 0.65 + 0.44 * D : D)), M.position.set($, U, z + F.z), M.rotation.set(G, B, X), M.material.uniforms.alpha.value = D * D * (R ? 0.69 : 0.95) * (1 - pt((b - 0.51) / 0.28));
    });
  }
  return {
    decorate: _,
    accent: y,
    passage: g,
    dispose() {
      for (const m of [...u.map((b) => b.mesh), ...f, ...d, ...p.flat()]) m.material.dispose();
    }
  };
}
function Cg(i, t) {
  const e = {
    paper: { value: new ee() },
    sun: { value: new ee() },
    ice: { value: new ee() },
    drift: { value: new qt() },
    time: { value: 0 },
    aspect: { value: 1 },
    light: { value: 0 }
  }, n = new sn({
    depthWrite: !1,
    depthTest: !1,
    uniforms: e,
    vertexShader: `varying vec2 v;
 void main(){ v=uv; gl_Position=vec4(position.xy*2.,.999,1.); }`,
    fragmentShader: `uniform vec3 paper,sun,ice;
 uniform vec2 drift;
 uniform float time,aspect,light;
 varying vec2 v;
 void main(){
 vec2 p=v-.5;
 vec3 base=mix(paper,sun,smoothstep(.0,1.25,length(p-vec2(.4,.28))));
 base=mix(base,ice,.72*exp(-4.*dot(p+vec2(-.31,.23),p+vec2(-.31,.23))));
 float glow=.37*exp(-3.*dot(p,p));
 p.x*=aspect;
 for(int i=0;i<2;i++){
  float scale=3.5+4.*float(i);
  vec2 q=(p+drift*.19)*scale+vec2(.11,-.15)*time;
  vec2 id=floor(q);
  vec2 h=fract(sin(vec2(dot(id,vec2(17.89,93.71)),dot(id,vec2(77.78,16.84))))*3198.146);
  vec2 d=fract(q)-.28-.44*h;
  float r=length(d);
  glow+=(1.-smoothstep(.016,.06+.122*h.y,r))*(.12+.24*h.x);
  glow+=.34*exp(-1800.*r*r);
 }
 gl_FragColor=vec4(mix(base,vec3(1.),clamp(glow+.13*light,0.,1.)),1.);
 #include <colorspace_fragment>
 }`
  }), r = new Se(t, n);
  r.frustumCulled = !1, r.renderOrder = -2e3, i.add(r);
  const s = new ee();
  return {
    update(a, o, c, l, u, f, d, p) {
      e.paper.value.set(a[0]).lerp(s.set(o[0]), c), e.sun.value.set(a[1]).lerp(s.set(o[1]), c), e.ice.value.set(a[3]).lerp(s.set(o[3]), c), e.time.value = l, e.light.value = p, e.aspect.value = u, e.drift.value.set(f, d);
    },
    // Folia 的透明背景模式：连天空背景一起关掉，只留文字与译文框。
    setVisible(a) {
      r.visible = a;
    },
    dispose() {
      n.dispose();
    }
  };
}
const { sin: ae, cos: Ie } = Math;
function Pg(i) {
  const t = new Bm({ canvas: i, antialias: !1, alpha: !0, powerPreference: "high-performance" }), e = new Ch(), n = new en(46, 1, 10, 34e3), r = new Oi();
  let s = !1, a;
  const o = Ag(), c = Cg(e, r);
  let l = [], u = [], f = null, d = "", p = !0, _ = -1, y = -1, g = "", m = [], b = [], T = -1, E = -1, h = [], v = -1, x = -1, A = 0, M = 1600, S = [], R = null;
  const P = (B) => {
    const X = new Cl(B);
    return X.colorSpace = ke, new Ii({ map: X, transparent: !0, depthWrite: !1, depthTest: !1 });
  }, O = (B) => {
    B.map?.dispose(), B.dispose();
  };
  function D(B) {
    const X = new Pi(), q = S[B];
    e.add(X);
    const xt = u[B], Et = h[B] >= Ti, J = s ? [] : yg(h[B], M, xt).map((at) => Ua(X, r, at)), et = [], gt = (at, j) => {
      const yt = P(at);
      et.push(yt);
      const ct = new Se(r, yt);
      return ct.renderOrder = j, X.add(ct), ct;
    }, Nt = Math.max(S[B + 1]?.timeMs ?? 1 / 0, (q.words && q.words.length ? q.words[q.words.length - 1].startMs : q.timeMs) + 420), { glyphs: it, bottom: _t, em: vt } = pg(
      q,
      M,
      B,
      xt,
      h[B],
      d,
      R?.title ?? "",
      Nt,
      p,
      E
    ), L = it.map((at, j) => {
      const yt = gt(at.image, 200 + j * 1e-3), ct = at.mark.held && p ? gg() : void 0;
      ct && (yt.geometry = ct.geometry);
      const ht = new Se(
        yt.geometry,
        new Ii({
          map: yt.material.map,
          color: xt[5],
          transparent: !0,
          depthTest: !1,
          depthWrite: !1
        })
      );
      return X.add(ht), { ...at, mesh: yt, shell: ht, jelly: ct };
    }), It = !s && !Et && h[B] >= ni ? $m(h[B], L, M, vt, xt, gt, X, o) : null, lt = q.translation?.trim() ? mg(q.translation.trim(), M, xt[8]) : null, ft = lt ? gt(lt.image, 280) : null, ot = [];
    for (let at = 0; at < L.length; ) {
      const j = L[at];
      let yt = at, ct = 0, ht = 0, wt = 0, At = 0, Lt = j.end;
      for (; yt < L.length && L[yt].onset === j.onset && L[yt].row === j.row; )
        ct += L[yt].x, ht += L[yt].y, wt += L[yt].depth, At += L[yt].rot, Lt = Math.max(Lt, L[yt].end), yt++;
      ot.push({
        row: j.row,
        depth: wt / (yt - at),
        angle: At / (yt - at),
        held: j.mark.held,
        featured: j.mark.key || j.mark.held || !!j.mark.repeat,
        span: Math.abs(L[yt - 1].x - j.x) + (L[yt - 1].advance + j.advance) * 0.5,
        x: ct / (yt - at),
        y: ht / (yt - at),
        onset: j.onset,
        end: Lt
      }), at = yt;
    }
    const zt = ou(ot, M, vt, b[B], l[B].dir), St = s ? null : wg(o, X, zt, xt, vt), Ht = L.reduce((at, j) => Math.max(at, j.time), q.timeMs), ne = vg(L, vt, X, o, xt, B, r, s), ie = !s && !Et && !It && B % 3 !== 2 && M > 820 ? $l(q.text) : null, I = ie ? gt(ie.image, -144) : null, w = h[B] % 6, Y = s ? [] : Array.from(
      { length: 4 },
      () => Array.from({ length: 3 }, (at, j) => {
        const yt = [Z, xt[2], Z][j], ct = ["arc", "bar", "diamond", "wave", "circle", "tick"][w], ht = vt * (1.58 + 0.24 * j);
        return Ua(X, r, {
          shape: ct,
          color: yt,
          x: 0,
          y: 0,
          w: ht,
          h: ct === "wave" ? vt * 0.23 : ct === "bar" ? 12 : ht,
          z: 90 + j,
          delay: -0.01,
          angle: j * 2.1,
          radius: ct === "arc" ? 16 : ct === "wave" ? 7 : 5,
          pitch: vt * 0.38,
          sweep: 0.21
        });
      })
    ), tt = new Pi();
    e.add(tt);
    const ut = s ? null : Rg(o, X, tt, B, M, xt, h[B]), nt = s ? [] : Array.from(
      { length: 9 },
      (at, j) => Ua(tt, r, {
        shape: "bar",
        color: j % 3 === 0 ? Z : xt[1 + j % 4],
        x: 0,
        y: (j - 4) * 121 + 29 * ae(j * 7 + B),
        z: -230 + j * 23,
        w: M * (0.25 + 0.11 * (j % 5)),
        h: [7, 14, 31, 10, 42][j % 5],
        angle: 0,
        delay: -0.01,
        radius: 32,
        print: j % 5 === 1 ? "stripes" : "solid",
        pitch: 20
      })
    );
    return {
      solo: ne,
      guide: zt,
      first: ot[0],
      last: ot.at(-1),
      focus(at) {
        return ru(ot, at);
      },
      update(at, j, yt, ct, ht) {
        const wt = ct ? j.spacing : 1, At = Qr(l, B, M, wt, j.bank * ct), Lt = At.route, Mt = ht - B;
        if (tt.visible = !s && !!ct && !At.deep && !At.drop && Mt > 0.04 && Mt < 0.96, tt.visible) {
          const Ot = Qr(l, B + 1, M, wt, 0);
          tt.position.set((At.x + Ot.x) * 0.5, (At.y + Ot.y) * 0.5, (At.z + Ot.z) * 0.5), tt.rotation.z = Math.atan2(Ot.y - At.y, Ot.x - At.x), ut.passage(
            Lt,
            Mt,
            Math.hypot(Ot.x - At.x, Ot.y - At.y),
            Ot.z - At.z,
            At.dir,
            tt.rotation.z
          ), nt.forEach((Vt, Pe) => {
            if (At.float || Yo(Lt) || Lt === ui) {
              Vt.mesh.visible = !1;
              return;
            }
            const on = Bt((Mt - 0.05 - Pe % 4 * 0.048) / 0.76);
            Vt.animate(on * 1.22, 0, (on - 0.49) * 1.13 + 0.25, at * 1e-3, 0), Vt.mesh.position.x = M * ((Pe % 4 - 1.5) * 0.076 + (0.5 - on) * (0.31 + 0.11 * (Pe % 3))), Vt.mesh.material.uniforms.alpha.value = 0.73 * ae(on * Math.PI) ** 2;
          });
        }
        const Yt = Bt(Mt), k = Lt === yr ? pt((Yt - 0.18) / 0.48) : 0, mt = lg(l, B, Mt, j.bank), bt = Mt < 0 ? l[B - 1] : void 0;
        if (bt?.route === vn && Mt > -1) {
          const Ot = 1 - Gl(1 + Mt);
          mt.z -= Ot * (l[B].z - bt.z) * wt * 1.12;
        }
        const Tt = ct && At.deep && Lt !== vn ? pt((Yt - 0.1) / 0.254) : 0, rt = ct ? mt.opacity : 1;
        X.position.set(At.x + ct * mt.x, At.y + ct * mt.y, At.z + ct * mt.z), X.rotation.set(ct * mt.rx, ct * mt.ry, At.roll + ct * mt.rz, "ZXY"), X.scale.setScalar(ct ? mt.scale : 1);
        const st = iu(S, B, at, j.travel), { detail: Dt, exit: Ft } = st, Jt = bt?.deep ? Math.max(st.enter, pt((1 + Mt - 0.115) / 0.53)) : st.enter, $t = at * 1e-3 * ct, fe = ct * (j.levity ?? 1) * (Et ? 1 : 0.53 * Jo(l, ht));
        if (fe) {
          const Ot = $t * 0.84 + B * 1.82;
          X.position.y += fe * 21 * ae(Ot), X.rotation.x += fe * 0.047 * Ie(Ot * 0.73), X.rotation.y += fe * 0.062 * ae(Ot * 0.89);
        }
        const oe = B % 2 ? 1 : -1;
        X.visible = (!!ct || Mt === 0) && Jt > 0 && Ft < 1 && rt > 1e-3, X.renderOrder = Mt >= 0 ? 2 : 0, Mt < 0 && [Ui, mn, vn].includes(l[B - 1]?.route) && (X.renderOrder = 3), tt.renderOrder = 1;
        const wn = (j.expression ?? 1) * ct * pt(1 - Math.abs(Mt) * 1.98);
        if (ne.animate(at, X.visible ? wn : 0, rt * (1 - Tt)), !X.visible) return;
        const Xe = ct * Bt(j.follow) * Bt(j.guidance ?? 1) * (j.guideStar ?? 0.8);
        St?.update(at, Xe * pt(1 - Math.abs(Mt) * 1.86) * rt * (1 - Tt));
        const Me = (j.response ?? 1) * ct;
        let xn = 0, hi = 0, Mn = 0, Rn = 0;
        const fi = [];
        for (let Ot = ot.length - 1; Ot >= 0; Ot--) {
          const Vt = ot[Ot], Pe = at - Vt.onset, on = Math.min(1090, 478 + 0.56 * (Vt.end - Vt.onset));
          if (Pe < 0 || Pe >= on || !Me) continue;
          const jt = Pe / on, C = Math.sin(Math.PI * jt) * (1 - jt) ** 2;
          if (xn += Vt.x * C, hi += Vt.y * C, Mn += C, Rn >= Y.length || Vt.featured && wn > 0.15) continue;
          fi.push({ slot: Rn, anchor: Vt, p: jt, alpha: rt * Bt(jt * 14) * Bt(Me) * (1 - Ft), index: Ot });
          const V = Y[Rn++];
          for (let K = 0; K < V.length; K++) {
            const Q = V[K], H = Q.mesh;
            Q.animate(1, 1, 0, 0, 0);
            const dt = 1 - (1 - jt) ** 3, Rt = Math.min(1, 1.24 * Me * (1 - Ft) * Math.min(1, jt * 14) * (1 - jt) ** 1.4), Ut = K * 2.094 + B * 0.7 + dt * 0.81;
            H.material.uniforms.alpha.value = Rt * rt;
            const Pt = vt * (0.47 + 0.69 * dt);
            w === 0 ? (H.position.set(Vt.x, Vt.y, 50), H.rotation.z = Ut, H.scale.set(Pt * (1.52 + 0.28 * K) + (Vt.span - vt) * 0.75, Pt * (1.52 + 0.28 * K), 1)) : w === 1 ? (H.position.set(Vt.x + oe * (dt - 0.44) * vt * 0.76, Vt.y - vt * (0.47 + 0.1 * K), 50), H.rotation.z = 0.11 * oe, H.scale.set(Vt.span * (1.18 - 0.24 * K) * Math.sin(jt * Math.PI), 9, 1)) : w === 3 ? (H.position.set(Vt.x, Vt.y - vt * (0.58 + K * 0.094), 36), H.scale.set(Vt.span * 1.15, vt * 0.21, 1), H.rotation.z = 0.055 * oe, H.material.uniforms.ends.value.set(pt((jt - 0.4) / 0.6), pt((jt - K * 0.05) / 0.43)), H.material.uniforms.shift.value = jt * vt) : w === 4 ? (H.position.set(Vt.x + (K - 1) * Vt.span * 0.45, Vt.y + vt * (dt * 0.9 - 0.32), -14), H.scale.setScalar(vt * (0.34 + 0.27 * ae(jt * Math.PI)) * (1 + K * 0.18))) : w === 5 ? (H.position.set(
              Vt.x + Vt.span * (dt - 0.5) + (K - 1) * vt * 0.35,
              Vt.y + vt * (0.52 + 0.28 * ae(jt * Math.PI)),
              84
            ), H.rotation.z = dt * 2.9 + K * 0.66, H.scale.setScalar(vt * (0.17 + 0.16 * ae(jt * Math.PI)))) : (H.position.set(Vt.x + Pt * Ie(Ut), Vt.y + Pt * ae(Ut), 54), H.rotation.z = Ut, H.scale.setScalar((0.12 + 0.25 * Math.sin(jt * Math.PI)) * vt));
          }
        }
        for (; Rn < Y.length; Rn++) for (const Ot of Y[Rn]) Ot.mesh.visible = !1;
        Mn && (xn /= Mn, hi /= Mn);
        const Bi = Math.min(1, Mn * 2 + ne.light * 0.38) * Me;
        ut?.decorate(
          ct ? Jt : 1,
          ct ? Dt : 1,
          ct ? Math.max(Ft, Yt * 0.93) : 0,
          $t,
          yt,
          xn,
          hi,
          Bi,
          rt,
          fe
        );
        for (const Ot of fi) ut?.accent(Ot.slot, Ot.anchor.x, Ot.anchor.y, Ot.anchor.span, vt, Ot.p, Ot.alpha, Ot.index);
        for (const Ot of J) {
          if (Ot.animate(ct ? Jt : 1, ct ? Dt : 1, Ft, $t, yt, xn, hi, Bi), fe && Ot.mesh.visible) {
            const Vt = Ot.mesh, Pe = $t * 0.53 + 7e-3 * Vt.renderOrder + B;
            Vt.position.y += fe * (Vt.renderOrder > 0 ? 48 : 24) * ae(Pe), Vt.position.z += fe * 47 * Ie(Pe), Vt.rotation.z += fe * 0.044 * ae(Pe);
          }
          Ot.mesh.material.uniforms.alpha.value *= rt * (1 - Tt);
        }
        const di = m[B] || j.style, Er = di ? di - 1 : [0, 3, 2, 6, 7, 1, 5, 4, 10, 9, 11, 8][B % 12];
        if (L.forEach((Ot, Vt) => {
          const Pe = Vt / Math.max(1, L.length - 1), on = Ot.letter && !di ? 12 : di || !p ? Er : Ot.mark.repeat ? 9 : Ot.mark.held ? 11 : Ot.mark.key ? 8 : Er, jt = Hm(
            Ot,
            at,
            vt,
            on,
            (Er * 3 + 5 + Math.floor(B / 8)) % 8,
            Nt + 42 + Pe * Math.min(315, j.travel * 0.24),
            !ct,
            j.spring
          ), C = Ot.mesh;
          if (C.visible = Ot.shell.visible = !!jt, !jt) {
            ne.echo(Vt, Ot, 0);
            return;
          }
          ne.pose(Vt, Ot, jt, at, j.jelly ?? 1);
          const V = fe * (Et ? 1 : 0.43), K = $t * 1.36 + B * 0.886 + Ot.word * 1.44 + Ot.row, Q = Ot.depth * ct + V * 57 * Ie(K * 0.72);
          if (V) {
            const Wt = at - Ot.onset, Gt = ae(Math.PI * Bt(Wt / Math.min(1220, 580 + (Ot.end - Ot.onset) * 0.51))) ** 2;
            jt.x += vt * 0.032 * V * Ie(K), jt.y += vt * V * (0.096 * ae(K) + 0.092 * Gt * Me), jt.ry += 0.083 * V * Ie(K), jt.rz += 0.039 * V * ae(K * 0.88);
          }
          const H = 1 - Q / 1292, dt = Lt === Sr ? pt((Yt - 0.07 - 0.16 * Math.abs(Pe - 0.5)) / 0.61) * ct : 0, Rt = k * ct + Tt * 0.7, Ut = Ot.x < 0 ? -1 : 1, Pt = ct * (0.08 * ae($t * 1.3 + Ot.word) + 0.05 * Ie(Ot.row + B));
          if (C.position.set(
            jt.x * H + Ut * (Rt * 0.44 + dt * 0.61) * M,
            jt.y * H + Rt * (jt.y + vt * 0.62 * ae(B + Vt)),
            jt.z + Q + Rt * 225 + ae(dt * Math.PI) * 182
          ), C.scale.set(jt.w * H, jt.h * H, 1), C.rotation.set(
            jt.rx + Pt * 0.6,
            jt.ry + Pt + (Rt * 1.1 - dt * 1.36) * Ut,
            jt.rz + Rt * 0.26 * Ut
          ), Tt) {
            const Wt = Lt === Bn ? 1.15 : Lt === ri ? -0.69 : 0.13;
            C.rotation.z += At.dir * Wt * Tt, C.position.y += Tt * (Lt === Sn ? 302 : vt * 0.33 * ae(Ot.word * 1.71));
          }
          C.material.opacity = jt.opacity * rt, C.material.map.repeat.x = jt.crop, C.renderOrder = 200 + Q * 6e-3 + Vt * 1e-4, ne.echo(Vt, Ot, at - Ot.time);
          const kt = Ot.shell;
          kt.position.copy(C.position), kt.rotation.copy(C.rotation), kt.scale.copy(C.scale), kt.translateZ(-Math.min(29, vt * 0.099)), kt.renderOrder = C.renderOrder - 4e-5, kt.material.opacity = C.material.opacity * 0.85;
        }), It?.animate(at, $t, ct, Jt, Ft, rt * (1 - Tt), Bi, yt), I && ie) {
          const Ot = pt((at - Ht - 135) / 260), Vt = Math.min(365, M * 1.54 / ie.ratio);
          I.scale.set(Vt * ie.ratio, Vt, 1), I.position.set(M * oe * (0.09 * ae($t * 0.67) - Ft * 0.2), oe * 424, -144), I.rotation.z = [0.098, 0.14, 0, 0.26, -0.13, 0][B % 6], I.material.opacity = rt * 0.27 * Ot * (1 - pt(Ft * 1.6));
        }
        if (ft && lt) {
          const Ot = pt((at - (ot[0]?.onset ?? q.timeMs) + 15) / 205), Vt = pt((at - Nt + 70) / 310);
          ft.position.set(M * 0.075 * (Ot - 1 + Vt) * oe, Math.max(-353, _t - 64), 14), ft.scale.set(lt.w, lt.h * Ot * (1 - Vt), 1), ft.rotation.z = oe * 0.028, ft.material.opacity = rt * (1 - Tt) * Ot * (1 - Vt);
        }
      },
      dispose() {
        J.forEach((at) => at.dispose());
        for (const at of Y) for (const j of at) j.dispose();
        It?.dispose(), ne.dispose(), St?.dispose(), ut?.dispose(), L.forEach((at) => {
          at.jelly?.geometry.dispose(), at.shell.material.dispose();
        }), et.forEach(O), nt.forEach((at) => at.dispose()), e.remove(X, tt);
      }
    };
  }
  const N = /* @__PURE__ */ new Map();
  function F() {
    N.forEach((B) => B.dispose()), N.clear();
  }
  function $(B, X) {
    if (!B || !X) return;
    const q = Math.min(devicePixelRatio, 2, Math.sqrt(33e5 / (B * X)));
    t.setSize(Math.round(B * q), Math.round(X * q), !1), n.aspect = B / X, n.updateProjectionMatrix();
    const xt = Math.min(1850, Math.round(1e3 * n.aspect));
    Math.abs(xt - M) > 24 && (F(), M = xt);
  }
  const U = new W(), z = new W();
  function G(B, X, q, xt = 0, Et = !1, J = null) {
    const et = !!q.transparentBackground;
    s = et;
    const gt = [
      q.guideIds,
      q.dropEnabled,
      q.dropHeight,
      q.deepEnabled,
      q.routeIds,
      q.layoutIds,
      q.styleIds,
      q.paletteIds,
      et
    ].join("|");
    if (gt !== g || B !== R || f !== J || d !== (q.keywords ?? "") || p !== (q.expression ?? 1) > 0 || _ !== q.depth || y !== q.route || T !== q.layout || E !== (Et ? 1 : q.reveal ?? 0) || q.palette !== v || q.splitChance !== x || q.maxParts !== A) {
      g = gt, x = q.splitChance, A = q.maxParts, v = q.palette, F(), S = eu(B, x, A), R = B, f = J, y = q.route;
      const rt = Wl(B.trackKey);
      T = q.layout, E = Et ? 1 : q.reveal ?? 0, d = q.keywords ?? "", p = (q.expression ?? 1) > 0, _ = q.depth, l = og(
        S,
        rt,
        y,
        _,
        q.deepEnabled,
        q.routeIds,
        q.dropEnabled,
        q.dropHeight
      ), h = ug(S, rt, T, l, q.layoutIds);
      const st = Hr(q.styleIds ?? [], rt ^ 17150), Dt = Hr(q.paletteIds ?? [], rt ^ 32442);
      m = S.map(() => st());
      const Ft = Hr(
        q.guideIds?.length ? q.guideIds : sl.slice(1).map((Jt, $t) => $t + 1),
        rt ^ 30095
      );
      b = S.map(() => Ft()), u = l.map((Jt, $t) => Eg($t, q.paletteIds?.length ? Dt() : v, J, rt));
    }
    const { position: Nt, active: it, settling: _t } = nu(S, X, q.travel, l, q.flightSpeed), vt = Et ? it : Nt, L = Et ? 0 : 1, It = Bt(xt) * L * q.beat, lt = q.bank * L, ft = X * 1e-3 * L, ot = ql(l, vt, M, L ? q.spacing : 1, lt);
    cg(ot, l, it, M, q.spacing, lt, _t * L * (q.cameraSpring ?? 1));
    const zt = L * Jo(l, vt) * (q.levity ?? 1);
    zt && (ot.x += zt * M * 0.019 * ae(ft * 0.68), ot.y += zt * 40 * Ie(ft * 0.88), ot.roll += zt * lt * 0.073 * ae(ft * 0.72 + 0.4), ot.pull += zt * (42 + 49 * ae(ft * 0.76)), ot.swivel += zt * 0.094 * Ie(ft * 0.62), ot.tilt += zt * 0.064 * ae(ft * 0.72));
    const St = { x: 0, y: 0, zoom: 0, yaw: 0, pitch: 0, roll: 0 }, Ht = L * (q.guidance ?? 1);
    let ne = 0, ie = 0, I = 0, w = 0, Y = 0;
    const tt = X >= (S[it].timeMs + (S[it + 1]?.timeMs ?? 1 / 0)) * 0.5, ut = Math.max(0, it - 1), nt = Math.min(S.length - 1, it + (tt ? 2 : 1));
    for (const [rt, st] of N)
      (rt < ut || rt > nt) && (st.dispose(), N.delete(rt));
    for (let rt = ut; rt <= nt; rt++) {
      N.has(rt) || N.set(rt, D(rt));
      const st = N.get(rt);
      st.update(X, q, It, L, vt);
      const Dt = st.focus(X + 30), Ft = pt(1 - Math.abs(rt - vt));
      ie += Ft * st.solo.light;
      const Jt = L * (q.expression ?? 1) * Ft;
      let $t = Ft;
      const fe = q.follow && Ht ? Ft * Ft * Ht * ot.free : 0, oe = fe ? st.guide.frame(X) : null, wn = oe ? Bt(fe * oe.strength) : 0;
      ne += wn * Bt(q.follow);
      let Xe = 0;
      if (Jt && q.follow) {
        const Me = st.solo.focus(X);
        Xe = Bt(Jt * Me.strength);
        for (const xn of Object.keys(St))
          St[xn] += Jt * Me[xn] * (1 - 0.24 * wn);
        $t *= 1 - 0.22 * Jt * Me.strength;
      }
      if (oe) {
        const Me = fe * (1 - 0.23 * Xe);
        St.x += Me * oe.x, St.y += Me * oe.y, St.zoom += Me * oe.zoom * (1 - 0.33 * Xe), St.roll += Me * oe.roll, St.yaw += Me * oe.yaw, St.pitch += Me * oe.pitch, $t *= 1 - wn;
      }
      I += $t * Dt.x, w += $t * Dt.y, Y += $t * Dt.sustain;
    }
    const at = L * (q.follow ?? 1) * (1 - 0.24 * zt);
    let j = 0, yt = 0;
    if (ot.focus) {
      const rt = Math.floor(vt), st = N.get(rt)?.last, Dt = N.get(rt + 1)?.first, Ft = pt((ot.u - 0.26) / 0.48);
      j = ((st?.x ?? 0) * (1 - Ft) + (Dt?.x ?? 0) * Ft) * ot.focus * 0.85 * at, yt = ((st?.y ?? 0) * (1 - Ft) + (Dt?.y ?? 0) * Ft) * ot.focus * 0.85 * at;
    }
    const ct = 1 - 0.91 * Bt(ne), ht = St.x * at + j + ot.free * (ct * M * 0.014 * ae(ft * 0.89) + at * 0.237 * I), wt = St.y * at + yt + ot.free * (ct * 15 * ae(ft * 0.73) + at * 0.32 * w), At = ot.roll + St.roll * lt * at;
    U.set(ot.x + ht * Ie(At) - wt * ae(At), ot.y + wt * Ie(At) + ht * ae(At), ot.z);
    const Mt = 1292 + (h[Math.round(vt)] >= ni ? 1 : 0) * 57 * pt(1 - 2 * Math.abs(vt - Math.round(vt))) + q.pull * (L * (ct * (37 * Ie(ft * 0.91) + 24 * ae(ft * 0.61)) + ot.pull * (0.59 + 0.31 * q.spacing)) - at * (73 * Y + St.zoom)), Yt = St.yaw * at + ot.swivel + ot.free * (ct * 0.142 * ae(ft * 0.83) + at * I / M * 0.16), k = St.pitch * at + ot.tilt + ot.free * (ct * L * 0.105 * Ie(ft * 0.84) + at * w * 13e-5);
    z.set(Yt * Ie(At) - k * ae(At), Yt * ae(At) + k * Ie(At), 1).normalize();
    const mt = Mt >= 1068 ? Mt : 988 + 80 * Math.exp((Mt - 1068) / 80);
    n.position.copy(U).addScaledVector(z, q.cameraSpring === 0 ? Math.max(988, Mt) : mt), n.up.set(-ae(At), Ie(At), 0), n.lookAt(U);
    const bt = 46 + ot.wide * L * Math.min(1, 0.55 + 0.45 * q.pull);
    n.fov !== bt && (n.fov = bt, n.updateProjectionMatrix());
    const Tt = Math.floor(vt);
    !et && L && (l[Tt].deep || l[Tt].drop) ? (a ??= Mg(e)).frame(
      l[Tt],
      l[Tt + 1],
      vt - Tt,
      q.spacing,
      u[Tt],
      u[Tt + 1],
      ft,
      It,
      M
    ) : et ? (a?.dispose(), a = void 0) : a && q.deepEnabled === !1 && q.dropEnabled === !1 ? (a.dispose(), a = void 0) : a?.hide(), c.setVisible(!et), et ? t.setClearColor(0, 0) : (t.setClearColor(723482, 1), c.update(
      u[Tt],
      u[Tt + 1],
      pt(vt - Tt),
      ft,
      n.aspect,
      U.x / M,
      U.y / 1e3,
      It * 0.35 + Y * at + ie * 0.64
    )), t.render(e, n);
  }
  return {
    draw: G,
    resize: $,
    clear: F,
    dispose() {
      F(), a?.dispose(), o.dispose(), c.dispose(), r.dispose(), t.dispose();
    }
  };
}
function Lg(i) {
  String(i ?? "").trim();
}
const Dg = {
  guides: sl,
  layouts: Yl,
  routes: rg,
  styles: zm,
  palettes: ["随句变色", "蜜桃", "苏打", "葡萄", "芒果", "跟随封面"],
  reveals: ["自动混合", "逐词", "逐字母"]
};
function Ig(i, t = {}) {
  const e = document.createElement("canvas");
  e.setAttribute("aria-hidden", "true"), e.style.cssText = "display:block;width:100%;height:100%;", i.appendChild(e);
  let n;
  try {
    n = Pg(e);
  } catch (s) {
    throw e.remove(), s;
  }
  const r = (s) => {
    s.preventDefault(), t.onContextLost?.();
  };
  return e.addEventListener("webglcontextlost", r), {
    canvas: e,
    draw(s, a, o, c = 0, l = !1, u = null) {
      n.draw(s, a, o, c, l, u);
    },
    resize(s, a) {
      n.resize(s, a);
    },
    clear() {
      n.clear();
    },
    /** 改字体：Zilux2 在每次重排时读 lyricFontStack，换字体后重建当前镜头。 */
    setFont(s) {
      Lg(s), n.clear();
    },
    dispose() {
      e.removeEventListener("webglcontextlost", r), n.dispose(), e.remove();
    }
  };
}
export {
  Dg as catalog,
  Ig as createCandyEngine
};
