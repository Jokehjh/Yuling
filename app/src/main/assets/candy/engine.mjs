const nr = (i) => i.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
function dl(i, t) {
  const e = i.map((n, r) => ({ key: nr(n.text), g: n, k: r })).filter((n) => n.key);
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
      const l = Math.min(t, e[n + a * r]?.g.onset ?? 1 / 0, c.end), u = c.onset === o.onset && l - o.onset >= a * 80, d = o.onset;
      for (let p = 0; p < a; p++) {
        const f = { group: e[n].k, beat: p, count: a }, g = e[n + r * p].k, M = e[n + r * (p + 1)]?.k ?? i.length;
        for (let _ = g; _ < M; _++) {
          const m = i[_];
          m.repeat = f, u && (m.onset = d + (l - d) * p / a, m.end = d + (l - d) * (p + 1) / a, m.time = m.onset + Math.min(42, (_ - g) * 18));
        }
      }
      n += a * r - 1;
      break;
    }
}
function cu(i, t, e, n) {
  const r = [], s = [];
  let a = "";
  for (const f of i) {
    let g = s.at(-1);
    (!g || g.mark.start !== f.onset || g.mark.repeat !== f.repeat) && (g = {
      mark: { start: f.onset, end: f.end, repeat: f.repeat, key: !1, held: !1, explicit: !1 },
      text: "",
      timed: !1,
      units: 0,
      offset: a.length
    }, s.push(g)), g.text += f.text, nr(f.text) && (a += nr(f.text), g.units++, g.timed || (g.timed = f.timed), g.mark.end = Math.max(g.mark.end, f.end)), r.push(g.mark);
  }
  const o = t.split(/[,，、;；|\n]+/).map(nr).filter(Boolean), c = nr(e), l = s.filter((f) => f.timed && f.units).map((f) => (f.mark.end - f.mark.start) / f.units).sort((f, g) => f - g), u = Math.min(520, l[Math.floor((l.length - 1) / 2)] ?? 350);
  let d, p = 1.48;
  for (const [f, g] of s.entries()) {
    const { mark: M } = g;
    if (!g.units) continue;
    const _ = s[f + 1]?.mark.start ?? n;
    M.end = Math.max(M.start + 65, Math.min(M.end, _, n));
    const m = M.end - M.start, T = m / g.units, E = nr(g.text), b = f ? M.start - s[f - 1].mark.end : 0, h = /[！!？?]/.test(g.text);
    if (M.held = g.timed && m >= 840 && T >= Math.max(398, u * 1.08), M.explicit = o.some((x) => {
      const A = a.indexOf(x, Math.max(0, g.offset - x.length + 1));
      return A >= 0 && A < g.offset + E.length;
    }), M.explicit) {
      M.key = !0;
      continue;
    }
    if (M.repeat || M.held || /^(的|了|着|和|与|得|地|是|在|the|a|of|to|and|は|の|が)$/.test(E)) continue;
    const v = (h ? 1.2 : 0) + (E.length >= 2 && c.includes(E) ? 1.32 : 0) + (g.timed ? Math.min(1.42, T / Math.max(130, u) * 0.68) : 0.26) + (b >= 135 ? 0.6 : 0) + (_ < 1 / 0 && _ - M.end >= 145 ? 0.36 : 0) + (E.length > 1 ? 0.27 : 0);
    v > p && (d = M, p = v);
  }
  return d && !r.some((f) => f.explicit) && (d.key = !0), r;
}
const Ot = (i) => Math.max(0, Math.min(1, i)), un = (i, t, e) => i + (t - i) * e;
function mt(i) {
  const t = Ot(i);
  return t * t * t * (10 + t * (-15 + 6 * t));
}
function lu(i) {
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
const uu = new Intl.Segmenter(void 0, { granularity: "grapheme" }), zs = (i) => Array.from(uu.segment(i), (t) => t.segment), nc = /^(?:[\p{Script=Latin}\p{N}'’\-]\p{M}*)+$/u;
function hu(i) {
  const t = zs(i.text.trim()), e = i.words.flatMap((c) => {
    const l = zs(c.text).filter((d) => d.trim()), u = Math.max(1, c.endMs - c.startMs);
    return l.map((d, p) => ({
      c: d,
      time: c.startMs + u * p / l.length,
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
    const d = e.slice(a, a + 4).findIndex((M) => M.c === c), p = d < 0 ? i.timeMs + n * l / t.length : e[a + d].time, f = d < 0 ? null : e[a + d];
    d >= 0 && (a += d + 1);
    const g = r.at(-1);
    g && !o && nc.test(c) && nc.test(g.text) ? (g.text += c, g.end = Math.max(g.end, f?.end ?? p)) : r.push({
      text: c,
      time: p,
      gap: o,
      onset: f?.onset ?? p,
      end: f?.end ?? p,
      timed: !!f,
      offset: u
    }), o = !1;
  }), r;
}
const pl = new Intl.Segmenter("zh", { granularity: "word" }), No = /* @__PURE__ */ new WeakMap();
function ks(i) {
  const t = No.get(i);
  if (t) return t;
  const e = hu(i), n = [...pl.segment(i.text.trim())], r = i.words.length >= 3 && i.words.every(
    (l, u, d) => zs(l.text).length === 1 && Math.abs(l.startMs - (i.timeMs + i.durationMs * u / d.length)) < 2
  ), s = !i.words.length || r;
  let a = 0;
  const o = Math.max(
    150,
    Math.min(i.durationMs || 3e3, s ? Math.min(6500, 850 + e.length * 325) : 1 / 0)
  ), c = e.map((l, u) => {
    for (; a + 1 < n.length && n[a + 1].index <= l.offset; ) a++;
    const d = /^[\p{P}]+$/u.test(l.text), p = s ? i.timeMs + o * 0.81 * n[a].index / Math.max(1, i.text.trim().length) : l.onset;
    return d && u > 0 ? l.onset = e[u - 1].onset : l.onset = p, { ...l, timed: l.timed && !s, end: s ? 0 : l.end };
  });
  for (let l = 0; l < c.length; ) {
    let u = l + 1;
    for (; u < c.length && c[u].onset === c[l].onset; ) u++;
    const d = c[u]?.onset ?? i.timeMs + o;
    for (let p = l; p < u; p++) {
      const f = c[p];
      f.end <= f.onset && (f.end = Math.max(f.onset + 90, d)), f.time = f.onset + Math.min(48, (p - l) * 19);
    }
    l = u;
  }
  return dl(c, i.timeMs + o), c;
}
function fu(i, t, e, n, r) {
  const s = Math.min(t, i.timeMs + (i.durationMs || 3e3)), a = 940;
  if (n <= 0 || s - i.timeMs < a * 2) return [i];
  let o = 2166136261;
  for (const _ of e + "|" + i.timeMs + "|" + i.text) o = Math.imul(o ^ _.charCodeAt(0), 16777619);
  const c = () => ((o = Math.imul(o, 1664525) + 1013904223) >>> 0) / 4294967296;
  if (c() >= n) return [i];
  const l = i.text.trim(), u = ks(i), d = new Set(Array.from(pl.segment(l), (_) => _.index)), p = u.map((_, m) => ({ k: m, time: _.onset, offset: _.offset })).filter(
    ({ k: _, time: m }) => _ > 0 && m > u[_ - 1].onset && m < s && !(u[_].repeat && u[_].repeat?.group === u[_ - 1].repeat?.group)
  ), f = Math.min(r, p.length + 1, Math.floor((s - i.timeMs) / a));
  if (f < 2) return [i];
  const g = 2 + Math.floor(c() * (f - 1)), M = [{ k: 0, time: i.timeMs, offset: 0 }];
  for (let _ = 1; _ < g; _++) {
    const m = M.at(-1), T = m.time + (s - m.time) / (g - _ + 1);
    let E, b = 1 / 0;
    for (const h of p) {
      if (h.time - m.time < a || s - h.time < a || h.k <= m.k) continue;
      const v = l.slice(m.offset, h.offset).trim(), x = l.slice(h.offset).trim();
      if (!/[\p{L}\p{N}]/u.test(v) || !/[\p{L}\p{N}]/u.test(x)) continue;
      const A = Math.max(0, h.time - u[h.k - 1].end), y = Math.abs(h.time - T) + c() * 135 - (d.has(h.offset) ? 240 : 0) - Math.min(280, A) - (/[，,。.!！?？、；;]$/u.test(v) ? 350 : 0) + (v.length === 1 || x.length === 1 ? 390 : 0);
      y < b && (E = h, b = y);
    }
    if (!E) break;
    M.push(E);
  }
  return M.length < 2 ? [i] : M.map((_, m) => {
    const T = M[m + 1] ?? { k: u.length, time: s, offset: l.length }, E = u.slice(_.k, T.k), b = {
      ...i,
      timeMs: _.time,
      durationMs: T.time - _.time,
      text: l.slice(_.offset, T.offset).trim(),
      words: E.map((h) => ({ text: h.text, startMs: h.onset, endMs: h.end, spaceBefore: h.gap }))
    };
    return No.set(b, E), b;
  });
}
function du(i, t = 0, e = 3) {
  const n = [];
  let r = "", s = -1 / 0;
  for (const o of lu(i)) {
    const c = n.at(-1), l = o.text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), u = l.length > 0 && l.length <= 6 && l === r && o.timeMs - s < 1350;
    if (r = l, s = o.timeMs, c && (o.timeMs - c.timeMs < 870 || u && o.timeMs - c.timeMs < 3420) && c.text.length + o.text.length < 58) {
      const d = ks(c), p = ks(o), f = [
        ...d.map((g) => ({ ...g })),
        ...p.map((g, M) => ({ ...g, gap: !M || g.gap, offset: g.offset + c.text.trim().length + 2 }))
      ];
      dl(f, o.timeMs + o.durationMs), n[n.length - 1] = {
        ...c,
        text: c.text.trim() + "  " + o.text.trim(),
        words: f.map((g) => ({ text: g.text, startMs: g.onset, endMs: g.end, spaceBefore: g.gap })),
        translation: [c.translation, o.translation].filter(Boolean).join("  "),
        durationMs: o.timeMs - c.timeMs + o.durationMs
      }, No.set(n[n.length - 1], f);
    } else n.push(o);
  }
  if (!t) return n;
  const a = new Set(i.lines.map((o) => o.timeMs));
  return n.flatMap(
    (o, c) => a.has(o.timeMs) ? fu(o, n[c + 1]?.timeMs ?? 1 / 0, i.trackKey, t, e) : [o]
  );
}
function pu(i, t, e, n, r = 0.8) {
  let s = 0, a = i.length;
  for (; s + 1 < a; ) {
    const u = s + a >> 1;
    i[u].timeMs <= t ? s = u : a = u;
  }
  let o = s, c = 0;
  for (let u = s; u >= 1; u--) {
    const d = t - i[u].timeMs;
    if (d > 3700) break;
    o += l(u, d) - 1;
  }
  for (let u = s + 1; u < i.length; u++) {
    const d = t - i[u].timeMs;
    if (d < -3700) break;
    o += l(u, d);
  }
  function l(u, d) {
    const p = Math.min(i[u].timeMs - i[u - 1].timeMs, (i[u + 1]?.timeMs ?? 1 / 0) - i[u].timeMs), f = n?.[u - 1]?.deep, g = n?.[u - 1]?.drop, M = n?.[u - 1]?.float, _ = Math.max(
      420,
      Math.min(
        p * (g ? 0.56 : M ? 0.63 : f ? 0.595 : 0.54),
        e * (g ? 0.97 : M ? 0.94 : f ? 0.84 / r : 0.56)
      )
    ), m = f || M || g ? i[u - 1].words.at(-1) : null, T = m ? Ot((m.startMs - i[u].timeMs + 520) / 360) : 0, E = Math.max(335, _ * (1 - 0.52 * T)), b = g ? Math.min(p * 0.31, E * (0.56 - 0.34 * T)) : Math.min(M ? 172 : f ? 148 : 96, E * 0.17) - T * E * 0.18;
    if (u === s && p > 460) {
      const v = (g ? 0.74 : 0.91) * E - b, x = Math.min(920, 535 + 0.39 * E, 0.92 * p - v);
      if (d < v) c = mt(g ? d / v : (d + b - 0.21 * E) / (0.7 * E));
      else if (d < v + x) {
        const A = (d - v) / x, y = A * 5.25;
        c = Math.exp(-0.74 * y) * (Math.cos(y) + 0.74 * Math.sin(y)) * (1 - mt((A - 0.56) / 0.44));
      }
      c *= mt((x - 145) / 255) * (0.55 + 0.45 * mt((p - 840) / 930));
    }
    const h = Math.max(E, Math.min(3400, p * 1.13));
    if (g) {
      const v = Ot(0.5 + (d + b) / (E * 2));
      return 0.9 * v * v * (3 - 2 * v) + 0.1 * mt(0.5 + (d + b) / (h * 2));
    }
    return 0.85 * mt(0.5 + (d + b) / (E * 2)) + 0.15 * mt(0.5 + (d + b) / (h * 2));
  }
  return { position: Math.max(0, Math.min(i.length - 1, o)), active: s, settling: c };
}
function mu(i, t, e, n) {
  const r = e - i[t].timeMs, s = i[t + 1]?.timeMs ?? 1 / 0, a = Math.min(n * 0.73, t ? (i[t].timeMs - i[t - 1].timeMs) * 0.83 : 500), o = s - i[t].timeMs;
  return {
    enter: Ot(t === 0 ? 0.81 + Math.max(0, e) / 510 : (r + a) / (a * 1.27)),
    detail: Ot(r / Math.min(1900, o * 0.78)),
    exit: Ot((e - s + 130) / Math.min(1210, n * 1.08))
  };
}
function gu(i, t) {
  let e = 0, n = 0, r = 0, s = 0;
  for (const o of i) {
    const c = mt(0.5 + (t + 70 - o.onset) / 1180) - mt(0.5 + (t + 70 - o.end) / 1180);
    c <= 0 || (r += c, e += o.x * c, n += o.y * c, s += c * mt((o.end - o.onset - 350) / 620) * mt((t - o.onset + 140) / 780));
  }
  const a = Math.sqrt(0.55 + r * r);
  return { x: e / a, y: n / a, sustain: s / a };
}
function _u(i, t, e) {
  let n = 0, r = 0, s = 0, a = 0, o = 0, c = 0, l = 0, u = 0;
  for (const { x: p, y: f, mark: g } of i) {
    const { held: M, repeat: _, key: m } = g, T = t - g.start, E = g.end - g.start, b = M ? E : Math.min(_ ? 400 : 640, Math.max(240, E));
    if (T <= -235 || T >= b + 600) continue;
    const h = mt((T + 235) / 530) * (1 - mt((T - b + 135) / 635)), v = mt((T + 160) / 515) * (1 - mt((T - b + 85) / 685)), x = Math.PI * mt((T + 180) / (b + 530));
    l += h, u += v, n += p * h * (_ ? 0.115 : 0.17), r += f * h * 0.21, c += v * (M ? 74 : m ? 120 : 52), o += h * (_ ? _.beat % 2 ? -0.028 : 0.028 : 0.036 * Math.sin(x)), a += h * (M ? 0.068 * Math.sin(x) : _ ? 0.044 * Math.sin(x) : -0.028), s += h * (M ? 0.112 * Math.cos(x) : m ? 0.072 * (e % 2 ? 1 : -1) : 0);
  }
  const d = (1 + l ** 4) ** -0.25;
  return {
    x: n * d,
    y: r * d,
    yaw: s * d,
    pitch: a * d,
    roll: o * d,
    zoom: c * (1 + u ** 4) ** -0.25,
    strength: l * d
  };
}
const vu = ["自动编排", "贴字滑轨", "跳糖接力", "环绕侧拍", "呼吸推拉"], { sin: di, cos: sa, PI: zi, tanh: Xn } = Math;
function xu(i, t, e) {
  const n = Math.hypot((t.x - i.x) / e, (t.y - i.y) / 1e3), r = i.row !== t.row || t.x - i.x < -e * 0.17, s = Ot((t.onset - i.onset) / 500), a = 490 + 470 * Ot(n * 1.35) + (r ? 185 + 195 * s : 0), o = r ? 390 + 158 * s : 265;
  return { duration: a, hopTime: o, turn: r, dx: (t.x - i.x) / e, dy: (t.y - i.y) / 1e3 };
}
function Mu(i, t, e, n, r) {
  const s = [...i].sort((M, _) => M.onset - _.onset), a = s.slice(1).map((M, _) => xu(s[_], M, t)), o = s.map((M, _) => {
    const m = a[_ - 1], T = a[_], E = s[_ + 1], b = E ? Math.min(E.onset, Math.max(M.onset + 100, M.end) + 340) : M.end + 118, h = Math.max(265, m?.hopTime ?? 0, T?.hopTime ?? 0), v = Math.max(120, M.end - M.onset), x = Math.max(m?.duration ?? 0, T?.duration ?? 0, 560), A = Ot((b - M.onset - 110) / 400), y = Math.min(M.span * 0.34, t * 0.185) * mt((v - 300) / 650), S = Ot(M.span / t);
    return { a: M, stop: b, duration: v, window: x, hopTime: h, pace: A, travel: y, size: S, lead: 42 + 55 * A };
  }), c = n === 2, l = n === 3, u = n === 4, d = s[0]?.onset ?? 0, p = Math.max(620, (s.at(-1)?.end ?? 0) - d);
  function f(M) {
    let _ = 0, m = 0, T = 0, E = 0, b = 0, h = 0, v = 0;
    const x = mt((M - d + 200) / (p + 400)), A = r * (2 * x - 1);
    for (const { a: L, stop: N, duration: O, window: Y, pace: D, travel: k, size: F, lead: z } of o) {
      const W = M - L.onset, ot = mt(0.5 + (W + z) / Y) - mt(0.5 + (M - N + z) / Y);
      if (ot <= 0) continue;
      const Et = mt((W + 130) / (O + 290)), At = di(zi * Et), J = L.held || O > 840, nt = J ? r * sa(zi * Et) : 0, ft = k * (Et * 2 - 1), Ft = L.x + ft * sa(L.angle), tt = L.y + ft * di(L.angle), j = Xn(L.depth / 180), bt = (1 - 0.64 * F) * (0.69 + 0.31 * D);
      m += ot * (Ft * (n === 1 ? 0.56 : l ? 0.42 : 0.47) + t * (0.032 * nt + (l ? 0.048 : 0.017) * A)), T += ot * (tt * (c ? 0.58 : 0.49) + (J ? 36 * At : 0) + (l ? r * 39 * di(zi * x) : 0)), h += ot * (Ft / t * 0.22 + (l ? 0.29 : 0.091) * A + 0.113 * nt), v += ot * (tt * 32e-5 + (l ? 0.141 * r * di(2 * zi * x) : 0.041 * j) + (J ? 0.064 * At : 0)), b += ot * (0.26 * L.angle + (l ? 0.109 : 0.039) * A + 0.034 * nt);
      const U = mt((W + 82) / (O * 0.7 + 250)) * (1 - mt((W - O + 100) / 520));
      E += ot * (bt * ((u ? 84 : 69) + (u ? 109 : 38) * U) + j * 24 + (J ? 29 * At : 0)), _ += ot;
    }
    const y = (0.22 + _ ** 4) ** -0.25, S = _ * y;
    m *= y, T *= y, E *= y, b *= y, h *= y, v *= y;
    let R = 0, P = 0, B = 0;
    for (const [L, N] of a.entries()) {
      const O = M - s[L + 1].onset, Y = Ot(0.5 + (O + 76) / N.duration);
      if (Y <= 0 || Y >= 1) continue;
      const D = di(zi * Y) ** 2, k = Ot(Math.hypot(N.dx, N.dy) * 3.4);
      R += D * k * (N.turn ? 72 : c ? 51 : 16), P += D * Xn(N.dx * 4) * (c ? 0.083 : 0.045), B += D * (N.turn ? 136 : (u ? 79 : 37) * k);
    }
    return {
      strength: S,
      x: t * 0.26 * Xn(m / (t * 0.26)),
      y: 211 * Xn((T + S * 93 * Xn(R / 93)) / 211),
      zoom: E - S * 141 * Xn(B / 141),
      yaw: h,
      pitch: v,
      roll: b + S * 0.098 * Xn(P / 0.098)
    };
  }
  function g(M) {
    let _ = 0, m = 0, T = 0, E = 0;
    for (const { a: v, stop: x, duration: A, travel: y, hopTime: S } of o) {
      const R = M - v.onset, P = mt(0.59 + R / S) - mt(0.59 + (M - x) / S);
      if (P <= 0) continue;
      const B = mt(R / A), L = y * (2 * B - 1);
      _ += P * (v.x + L * sa(v.angle)), m += P * (v.y + L * di(v.angle) + e * 0.64), E += P * (v.featured ? 0.42 : 1), T += P;
    }
    if (!T) return null;
    let b = 0;
    for (const [v, x] of a.entries()) {
      const A = Ot(0.59 + (M - s[v + 1].onset) / x.hopTime);
      b += di(zi * A) ** 2 * (x.turn ? 1.45 : 1);
    }
    const h = Xn(b);
    return {
      x: _ / T,
      y: Math.min(414, m / T + e * h * (c ? 0.49 : 0.29)),
      z: 45 + 109 * h,
      alpha: Ot(E),
      jump: h
    };
  }
  return { frame: f, tip: g };
}
const { sin: ic, PI: rc } = Math, Bn = 27, ml = 28, Fo = 29, Oo = 30, gl = 31, yu = 32, Ur = 33, Bo = (i) => i >= Bn && i < Ur, Va = ["浮空阶梯", "弦月星轨", "落羽信笺", "双子星桥", "潮汐丝带", "星尘透镜"], Ei = 40;
function Su(i) {
  return [
    [0.17, 697, -214],
    [0.54, 158, -274],
    [0.13, -686, 133],
    [0.47, 342, -116],
    [0.58, -127, 167],
    [0.23, 196, -776]
  ][i - Bn];
}
function Eu(i, t, e, n) {
  const r = ic(rc * e), s = ic(2 * rc * e);
  switch (i) {
    case Bn:
      return { x: -t * n * 0.079 * r, y: 0, z: 86 * s };
    case ml:
      return { x: 0, y: 267 * r, z: 264 * r };
    case Fo:
      return { x: t * n * 0.093 * s, y: 0, z: 124 * r };
    case Oo:
      return { x: t * n * 0.065 * r, y: -173 * r, z: 132 * r };
    case gl:
      return { x: 0, y: 154 * s, z: -122 * r };
    default:
      return { x: t * n * 0.106 * r, y: -106 * s, z: 0 };
  }
}
function bu(i, t, e, n) {
  switch (i) {
    case Bn:
      return { twist: -0.16 * e, tilt: 0.22 * e, swivel: t * 0.12 * n, pull: 94 * e, wide: 1.3 * e };
    case ml:
      return { twist: 0.19 * n, tilt: 0.16 * e, swivel: -t * 0.52 * e, pull: 146 * e, wide: 0 };
    case Fo:
      return { twist: 0.24 * n, tilt: -0.17 * e, swivel: t * 0.17 * n, pull: 118 * e, wide: 0 };
    case Oo:
      return { twist: 0.83 * e, tilt: 0.13 * n, swivel: t * 0.23 * e, pull: 204 * e, wide: 1.6 * e };
    case gl:
      return { twist: -0.23 * e, tilt: 0.16 * n, swivel: t * 0.2 * n, pull: 127 * n, wide: 0 };
    default:
      return { twist: -0.28 * e, tilt: -0.11 * n, swivel: t * 0.24 * e, pull: 58 * n, wide: 3.2 * e };
  }
}
function sc(i, t) {
  const e = Math.floor(t), n = t - e;
  return i[e].float ? 1 : n < 0.5 && i[e - 1]?.float ? 1 - mt(n * 2.6) : i[e + 1]?.float ? mt(1 - (1 - n) * 2.6) : 0;
}
/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */
const zo = "180", Tu = 0, ac = 1, Au = 2, _l = 1, wu = 2, Nn = 3, ci = 0, Ve = 1, On = 2, ai = 0, ar = 1, oc = 2, cc = 3, lc = 4, Ru = 5, bi = 100, Cu = 101, Pu = 102, Lu = 103, Du = 104, Iu = 200, Uu = 201, Nu = 202, Fu = 203, Wa = 204, Xa = 205, Ou = 206, Bu = 207, zu = 208, ku = 209, Hu = 210, Gu = 211, Vu = 212, Wu = 213, Xu = 214, qa = 0, Ya = 1, $a = 2, cr = 3, Ka = 4, Za = 5, Ja = 6, Qa = 7, vl = 0, qu = 1, Yu = 2, oi = 0, $u = 1, Ku = 2, Zu = 3, Ju = 4, Qu = 5, ju = 6, th = 7, xl = 300, lr = 301, ur = 302, ja = 303, to = 304, Ks = 306, eo = 1e3, Ai = 1001, Hs = 1002, Ke = 1003, eh = 1004, ls = 1005, yn = 1006, aa = 1007, wi = 1008, kn = 1009, Ml = 1010, yl = 1011, Vr = 1012, ko = 1013, Ci = 1014, Sn = 1015, es = 1016, Ho = 1017, Go = 1018, Wr = 1020, Sl = 35902, El = 35899, bl = 1021, Tl = 1022, gn = 1023, Xr = 1026, qr = 1027, Vo = 1028, Wo = 1029, Al = 1030, Xo = 1031, qo = 1033, Is = 33776, Us = 33777, Ns = 33778, Fs = 33779, no = 35840, io = 35841, ro = 35842, so = 35843, ao = 36196, oo = 37492, co = 37496, lo = 37808, uo = 37809, ho = 37810, fo = 37811, po = 37812, mo = 37813, go = 37814, _o = 37815, vo = 37816, xo = 37817, Mo = 37818, yo = 37819, So = 37820, Eo = 37821, bo = 36492, To = 36494, Ao = 36495, wo = 36283, Ro = 36284, Co = 36285, Po = 36286, nh = 3200, ih = 3201, rh = 0, sh = 1, ti = "", ke = "srgb", hr = "srgb-linear", Gs = "linear", oe = "srgb", ki = 7680, uc = 519, ah = 512, oh = 513, ch = 514, wl = 515, lh = 516, uh = 517, hh = 518, fh = 519, hc = 35044, Nr = 35048, fc = "300 es", En = 2e3, Vs = 2001;
class vr {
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
const Le = ["00", "01", "02", "03", "04", "05", "06", "07", "08", "09", "0a", "0b", "0c", "0d", "0e", "0f", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "1a", "1b", "1c", "1d", "1e", "1f", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "2a", "2b", "2c", "2d", "2e", "2f", "30", "31", "32", "33", "34", "35", "36", "37", "38", "39", "3a", "3b", "3c", "3d", "3e", "3f", "40", "41", "42", "43", "44", "45", "46", "47", "48", "49", "4a", "4b", "4c", "4d", "4e", "4f", "50", "51", "52", "53", "54", "55", "56", "57", "58", "59", "5a", "5b", "5c", "5d", "5e", "5f", "60", "61", "62", "63", "64", "65", "66", "67", "68", "69", "6a", "6b", "6c", "6d", "6e", "6f", "70", "71", "72", "73", "74", "75", "76", "77", "78", "79", "7a", "7b", "7c", "7d", "7e", "7f", "80", "81", "82", "83", "84", "85", "86", "87", "88", "89", "8a", "8b", "8c", "8d", "8e", "8f", "90", "91", "92", "93", "94", "95", "96", "97", "98", "99", "9a", "9b", "9c", "9d", "9e", "9f", "a0", "a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9", "aa", "ab", "ac", "ad", "ae", "af", "b0", "b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8", "b9", "ba", "bb", "bc", "bd", "be", "bf", "c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9", "ca", "cb", "cc", "cd", "ce", "cf", "d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8", "d9", "da", "db", "dc", "dd", "de", "df", "e0", "e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9", "ea", "eb", "ec", "ed", "ee", "ef", "f0", "f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9", "fa", "fb", "fc", "fd", "fe", "ff"], oa = Math.PI / 180, Lo = 180 / Math.PI;
function ns() {
  const i = Math.random() * 4294967295 | 0, t = Math.random() * 4294967295 | 0, e = Math.random() * 4294967295 | 0, n = Math.random() * 4294967295 | 0;
  return (Le[i & 255] + Le[i >> 8 & 255] + Le[i >> 16 & 255] + Le[i >> 24 & 255] + "-" + Le[t & 255] + Le[t >> 8 & 255] + "-" + Le[t >> 16 & 15 | 64] + Le[t >> 24 & 255] + "-" + Le[e & 63 | 128] + Le[e >> 8 & 255] + "-" + Le[e >> 16 & 255] + Le[e >> 24 & 255] + Le[n & 255] + Le[n >> 8 & 255] + Le[n >> 16 & 255] + Le[n >> 24 & 255]).toLowerCase();
}
function Qt(i, t, e) {
  return Math.max(t, Math.min(e, i));
}
function dh(i, t) {
  return (i % t + t) % t;
}
function ca(i, t, e) {
  return (1 - e) * i + e * t;
}
function Ar(i, t) {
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
class is {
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
    let c = n[r + 0], l = n[r + 1], u = n[r + 2], d = n[r + 3];
    const p = s[a + 0], f = s[a + 1], g = s[a + 2], M = s[a + 3];
    if (o === 0) {
      t[e + 0] = c, t[e + 1] = l, t[e + 2] = u, t[e + 3] = d;
      return;
    }
    if (o === 1) {
      t[e + 0] = p, t[e + 1] = f, t[e + 2] = g, t[e + 3] = M;
      return;
    }
    if (d !== M || c !== p || l !== f || u !== g) {
      let _ = 1 - o;
      const m = c * p + l * f + u * g + d * M, T = m >= 0 ? 1 : -1, E = 1 - m * m;
      if (E > Number.EPSILON) {
        const h = Math.sqrt(E), v = Math.atan2(h, m * T);
        _ = Math.sin(_ * v) / h, o = Math.sin(o * v) / h;
      }
      const b = o * T;
      if (c = c * _ + p * b, l = l * _ + f * b, u = u * _ + g * b, d = d * _ + M * b, _ === 1 - o) {
        const h = 1 / Math.sqrt(c * c + l * l + u * u + d * d);
        c *= h, l *= h, u *= h, d *= h;
      }
    }
    t[e] = c, t[e + 1] = l, t[e + 2] = u, t[e + 3] = d;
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
    const o = n[r], c = n[r + 1], l = n[r + 2], u = n[r + 3], d = s[a], p = s[a + 1], f = s[a + 2], g = s[a + 3];
    return t[e] = o * g + u * d + c * f - l * p, t[e + 1] = c * g + u * p + l * d - o * f, t[e + 2] = l * g + u * f + o * p - c * d, t[e + 3] = u * g - o * d - c * p - l * f, t;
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
    const n = t._x, r = t._y, s = t._z, a = t._order, o = Math.cos, c = Math.sin, l = o(n / 2), u = o(r / 2), d = o(s / 2), p = c(n / 2), f = c(r / 2), g = c(s / 2);
    switch (a) {
      case "XYZ":
        this._x = p * u * d + l * f * g, this._y = l * f * d - p * u * g, this._z = l * u * g + p * f * d, this._w = l * u * d - p * f * g;
        break;
      case "YXZ":
        this._x = p * u * d + l * f * g, this._y = l * f * d - p * u * g, this._z = l * u * g - p * f * d, this._w = l * u * d + p * f * g;
        break;
      case "ZXY":
        this._x = p * u * d - l * f * g, this._y = l * f * d + p * u * g, this._z = l * u * g + p * f * d, this._w = l * u * d - p * f * g;
        break;
      case "ZYX":
        this._x = p * u * d - l * f * g, this._y = l * f * d + p * u * g, this._z = l * u * g - p * f * d, this._w = l * u * d + p * f * g;
        break;
      case "YZX":
        this._x = p * u * d + l * f * g, this._y = l * f * d + p * u * g, this._z = l * u * g - p * f * d, this._w = l * u * d - p * f * g;
        break;
      case "XZY":
        this._x = p * u * d - l * f * g, this._y = l * f * d - p * u * g, this._z = l * u * g + p * f * d, this._w = l * u * d + p * f * g;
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
    const e = t.elements, n = e[0], r = e[4], s = e[8], a = e[1], o = e[5], c = e[9], l = e[2], u = e[6], d = e[10], p = n + o + d;
    if (p > 0) {
      const f = 0.5 / Math.sqrt(p + 1);
      this._w = 0.25 / f, this._x = (u - c) * f, this._y = (s - l) * f, this._z = (a - r) * f;
    } else if (n > o && n > d) {
      const f = 2 * Math.sqrt(1 + n - o - d);
      this._w = (u - c) / f, this._x = 0.25 * f, this._y = (r + a) / f, this._z = (s + l) / f;
    } else if (o > d) {
      const f = 2 * Math.sqrt(1 + o - n - d);
      this._w = (s - l) / f, this._x = (r + a) / f, this._y = 0.25 * f, this._z = (c + u) / f;
    } else {
      const f = 2 * Math.sqrt(1 + d - n - o);
      this._w = (a - r) / f, this._x = (s + l) / f, this._y = (c + u) / f, this._z = 0.25 * f;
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
      const f = 1 - e;
      return this._w = f * a + e * this._w, this._x = f * n + e * this._x, this._y = f * r + e * this._y, this._z = f * s + e * this._z, this.normalize(), this;
    }
    const l = Math.sqrt(c), u = Math.atan2(l, o), d = Math.sin((1 - e) * u) / l, p = Math.sin(e * u) / l;
    return this._w = a * d + this._w * p, this._x = n * d + this._x * p, this._y = r * d + this._y * p, this._z = s * d + this._z * p, this._onChangeCallback(), this;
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
class X {
  /**
   * Constructs a new 3D vector.
   *
   * @param {number} [x=0] - The x value of this vector.
   * @param {number} [y=0] - The y value of this vector.
   * @param {number} [z=0] - The z value of this vector.
   */
  constructor(t = 0, e = 0, n = 0) {
    X.prototype.isVector3 = !0, this.x = t, this.y = e, this.z = n;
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
    return this.applyQuaternion(dc.setFromEuler(t));
  }
  /**
   * Applies a rotation specified by an axis and an angle to this vector.
   *
   * @param {Vector3} axis - A normalized vector representing the rotation axis.
   * @param {number} angle - The angle in radians.
   * @return {Vector3} A reference to this vector.
   */
  applyAxisAngle(t, e) {
    return this.applyQuaternion(dc.setFromAxisAngle(t, e));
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
    const e = this.x, n = this.y, r = this.z, s = t.x, a = t.y, o = t.z, c = t.w, l = 2 * (a * r - o * n), u = 2 * (o * e - s * r), d = 2 * (s * n - a * e);
    return this.x = e + c * l + a * d - o * u, this.y = n + c * u + o * l - s * d, this.z = r + c * d + s * u - a * l, this;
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
    return la.copy(this).projectOnVector(t), this.sub(la);
  }
  /**
   * Reflects this vector off a plane orthogonal to the given normal vector.
   *
   * @param {Vector3} normal - The (normalized) normal vector.
   * @return {Vector3} A reference to this vector.
   */
  reflect(t) {
    return this.sub(la.copy(t).multiplyScalar(2 * this.dot(t)));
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
const la = /* @__PURE__ */ new X(), dc = /* @__PURE__ */ new is();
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
    const n = t.elements, r = e.elements, s = this.elements, a = n[0], o = n[3], c = n[6], l = n[1], u = n[4], d = n[7], p = n[2], f = n[5], g = n[8], M = r[0], _ = r[3], m = r[6], T = r[1], E = r[4], b = r[7], h = r[2], v = r[5], x = r[8];
    return s[0] = a * M + o * T + c * h, s[3] = a * _ + o * E + c * v, s[6] = a * m + o * b + c * x, s[1] = l * M + u * T + d * h, s[4] = l * _ + u * E + d * v, s[7] = l * m + u * b + d * x, s[2] = p * M + f * T + g * h, s[5] = p * _ + f * E + g * v, s[8] = p * m + f * b + g * x, this;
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
    const t = this.elements, e = t[0], n = t[1], r = t[2], s = t[3], a = t[4], o = t[5], c = t[6], l = t[7], u = t[8], d = u * a - o * l, p = o * c - u * s, f = l * s - a * c, g = e * d + n * p + r * f;
    if (g === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0);
    const M = 1 / g;
    return t[0] = d * M, t[1] = (r * l - u * n) * M, t[2] = (o * n - r * a) * M, t[3] = p * M, t[4] = (u * e - r * c) * M, t[5] = (r * s - o * e) * M, t[6] = f * M, t[7] = (n * c - l * e) * M, t[8] = (a * e - n * s) * M, this;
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
    return this.premultiply(ua.makeScale(t, e)), this;
  }
  /**
   * Rotates this matrix by the given angle.
   *
   * @param {number} theta - The rotation in radians.
   * @return {Matrix3} A reference to this matrix.
   */
  rotate(t) {
    return this.premultiply(ua.makeRotation(-t)), this;
  }
  /**
   * Translates this matrix by the given scalar values.
   *
   * @param {number} tx - The amount to translate in the X axis.
   * @param {number} ty - The amount to translate in the Y axis.
   * @return {Matrix3} A reference to this matrix.
   */
  translate(t, e) {
    return this.premultiply(ua.makeTranslation(t, e)), this;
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
const ua = /* @__PURE__ */ new Kt();
function Rl(i) {
  for (let t = i.length - 1; t >= 0; --t)
    if (i[t] >= 65535) return !0;
  return !1;
}
function Ws(i) {
  return document.createElementNS("http://www.w3.org/1999/xhtml", i);
}
function ph() {
  const i = Ws("canvas");
  return i.style.display = "block", i;
}
const pc = {};
function Yr(i) {
  i in pc || (pc[i] = !0, console.warn(i));
}
function mh(i, t, e) {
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
const mc = /* @__PURE__ */ new Kt().set(
  0.4123908,
  0.3575843,
  0.1804808,
  0.212639,
  0.7151687,
  0.0721923,
  0.0193308,
  0.1191948,
  0.9505322
), gc = /* @__PURE__ */ new Kt().set(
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
function gh() {
  const i = {
    enabled: !0,
    workingColorSpace: hr,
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
      return this.enabled === !1 || s === a || !s || !a || (this.spaces[s].transfer === oe && (r.r = zn(r.r), r.g = zn(r.g), r.b = zn(r.b)), this.spaces[s].primaries !== this.spaces[a].primaries && (r.applyMatrix3(this.spaces[s].toXYZ), r.applyMatrix3(this.spaces[a].fromXYZ)), this.spaces[a].transfer === oe && (r.r = or(r.r), r.g = or(r.g), r.b = or(r.b))), r;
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
      return r === ti ? Gs : this.spaces[r].transfer;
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
      return Yr("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."), i.workingToColorSpace(r, s);
    },
    toWorkingColorSpace: function(r, s) {
      return Yr("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."), i.colorSpaceToWorking(r, s);
    }
  }, t = [0.64, 0.33, 0.3, 0.6, 0.15, 0.06], e = [0.2126, 0.7152, 0.0722], n = [0.3127, 0.329];
  return i.define({
    [hr]: {
      primaries: t,
      whitePoint: n,
      transfer: Gs,
      toXYZ: mc,
      fromXYZ: gc,
      luminanceCoefficients: e,
      workingColorSpaceConfig: { unpackColorSpace: ke },
      outputColorSpaceConfig: { drawingBufferColorSpace: ke }
    },
    [ke]: {
      primaries: t,
      whitePoint: n,
      transfer: oe,
      toXYZ: mc,
      fromXYZ: gc,
      luminanceCoefficients: e,
      outputColorSpaceConfig: { drawingBufferColorSpace: ke }
    }
  }), i;
}
const re = /* @__PURE__ */ gh();
function zn(i) {
  return i < 0.04045 ? i * 0.0773993808 : Math.pow(i * 0.9478672986 + 0.0521327014, 2.4);
}
function or(i) {
  return i < 31308e-7 ? i * 12.92 : 1.055 * Math.pow(i, 0.41666) - 0.055;
}
let Hi;
class _h {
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
      Hi === void 0 && (Hi = Ws("canvas")), Hi.width = t.width, Hi.height = t.height;
      const r = Hi.getContext("2d");
      t instanceof ImageData ? r.putImageData(t, 0, 0) : r.drawImage(t, 0, 0, t.width, t.height), n = Hi;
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
      const e = Ws("canvas");
      e.width = t.width, e.height = t.height;
      const n = e.getContext("2d");
      n.drawImage(t, 0, 0, t.width, t.height);
      const r = n.getImageData(0, 0, t.width, t.height), s = r.data;
      for (let a = 0; a < s.length; a++)
        s[a] = zn(s[a] / 255) * 255;
      return n.putImageData(r, 0, 0), e;
    } else if (t.data) {
      const e = t.data.slice(0);
      for (let n = 0; n < e.length; n++)
        e instanceof Uint8Array || e instanceof Uint8ClampedArray ? e[n] = Math.floor(zn(e[n] / 255) * 255) : e[n] = zn(e[n]);
      return {
        data: e,
        width: t.width,
        height: t.height
      };
    } else
      return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."), t;
  }
}
let vh = 0;
class Yo {
  /**
   * Constructs a new video texture.
   *
   * @param {any} [data=null] - The data definition of a texture.
   */
  constructor(t = null) {
    this.isSource = !0, Object.defineProperty(this, "id", { value: vh++ }), this.uuid = ns(), this.data = t, this.dataReady = !0, this.version = 0;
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
          r[a].isDataTexture ? s.push(ha(r[a].image)) : s.push(ha(r[a]));
      } else
        s = ha(r);
      n.url = s;
    }
    return e || (t.images[this.uuid] = n), n;
  }
}
function ha(i) {
  return typeof HTMLImageElement < "u" && i instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && i instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && i instanceof ImageBitmap ? _h.getDataURL(i) : i.data ? {
    data: Array.from(i.data),
    width: i.width,
    height: i.height,
    type: i.data.constructor.name
  } : (console.warn("THREE.Texture: Unable to serialize Texture."), {});
}
let xh = 0;
const fa = /* @__PURE__ */ new X();
class Ue extends vr {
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
  constructor(t = Ue.DEFAULT_IMAGE, e = Ue.DEFAULT_MAPPING, n = Ai, r = Ai, s = yn, a = wi, o = gn, c = kn, l = Ue.DEFAULT_ANISOTROPY, u = ti) {
    super(), this.isTexture = !0, Object.defineProperty(this, "id", { value: xh++ }), this.uuid = ns(), this.name = "", this.source = new Yo(t), this.mipmaps = [], this.mapping = e, this.channel = 0, this.wrapS = n, this.wrapT = r, this.magFilter = s, this.minFilter = a, this.anisotropy = l, this.format = o, this.internalFormat = null, this.type = c, this.offset = new qt(0, 0), this.repeat = new qt(1, 1), this.center = new qt(0, 0), this.rotation = 0, this.matrixAutoUpdate = !0, this.matrix = new Kt(), this.generateMipmaps = !0, this.premultiplyAlpha = !1, this.flipY = !0, this.unpackAlignment = 4, this.colorSpace = u, this.userData = {}, this.updateRanges = [], this.version = 0, this.onUpdate = null, this.renderTarget = null, this.isRenderTargetTexture = !1, this.isArrayTexture = !!(t && t.depth && t.depth > 1), this.pmremVersion = 0;
  }
  /**
   * The width of the texture in pixels.
   */
  get width() {
    return this.source.getSize(fa).x;
  }
  /**
   * The height of the texture in pixels.
   */
  get height() {
    return this.source.getSize(fa).y;
  }
  /**
   * The depth of the texture in pixels.
   */
  get depth() {
    return this.source.getSize(fa).z;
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
    if (this.mapping !== xl) return t;
    if (t.applyMatrix3(this.matrix), t.x < 0 || t.x > 1)
      switch (this.wrapS) {
        case eo:
          t.x = t.x - Math.floor(t.x);
          break;
        case Ai:
          t.x = t.x < 0 ? 0 : 1;
          break;
        case Hs:
          Math.abs(Math.floor(t.x) % 2) === 1 ? t.x = Math.ceil(t.x) - t.x : t.x = t.x - Math.floor(t.x);
          break;
      }
    if (t.y < 0 || t.y > 1)
      switch (this.wrapT) {
        case eo:
          t.y = t.y - Math.floor(t.y);
          break;
        case Ai:
          t.y = t.y < 0 ? 0 : 1;
          break;
        case Hs:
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
Ue.DEFAULT_MAPPING = xl;
Ue.DEFAULT_ANISOTROPY = 1;
class ve {
  /**
   * Constructs a new 4D vector.
   *
   * @param {number} [x=0] - The x value of this vector.
   * @param {number} [y=0] - The y value of this vector.
   * @param {number} [z=0] - The z value of this vector.
   * @param {number} [w=1] - The w value of this vector.
   */
  constructor(t = 0, e = 0, n = 0, r = 1) {
    ve.prototype.isVector4 = !0, this.x = t, this.y = e, this.z = n, this.w = r;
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
    const c = t.elements, l = c[0], u = c[4], d = c[8], p = c[1], f = c[5], g = c[9], M = c[2], _ = c[6], m = c[10];
    if (Math.abs(u - p) < 0.01 && Math.abs(d - M) < 0.01 && Math.abs(g - _) < 0.01) {
      if (Math.abs(u + p) < 0.1 && Math.abs(d + M) < 0.1 && Math.abs(g + _) < 0.1 && Math.abs(l + f + m - 3) < 0.1)
        return this.set(1, 0, 0, 0), this;
      e = Math.PI;
      const E = (l + 1) / 2, b = (f + 1) / 2, h = (m + 1) / 2, v = (u + p) / 4, x = (d + M) / 4, A = (g + _) / 4;
      return E > b && E > h ? E < 0.01 ? (n = 0, r = 0.707106781, s = 0.707106781) : (n = Math.sqrt(E), r = v / n, s = x / n) : b > h ? b < 0.01 ? (n = 0.707106781, r = 0, s = 0.707106781) : (r = Math.sqrt(b), n = v / r, s = A / r) : h < 0.01 ? (n = 0.707106781, r = 0.707106781, s = 0) : (s = Math.sqrt(h), n = x / s, r = A / s), this.set(n, r, s, e), this;
    }
    let T = Math.sqrt((_ - g) * (_ - g) + (d - M) * (d - M) + (p - u) * (p - u));
    return Math.abs(T) < 1e-3 && (T = 1), this.x = (_ - g) / T, this.y = (d - M) / T, this.z = (p - u) / T, this.w = Math.acos((l + f + m - 1) / 2), this;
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
class Mh extends vr {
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
      minFilter: yn,
      depthBuffer: !0,
      stencilBuffer: !1,
      resolveDepthBuffer: !0,
      resolveStencilBuffer: !0,
      depthTexture: null,
      samples: 0,
      count: 1,
      depth: 1,
      multiview: !1
    }, n), this.isRenderTarget = !0, this.width = t, this.height = e, this.depth = n.depth, this.scissor = new ve(0, 0, t, e), this.scissorTest = !1, this.viewport = new ve(0, 0, t, e);
    const r = { width: t, height: e, depth: n.depth }, s = new Ue(r);
    this.textures = [];
    const a = n.count;
    for (let o = 0; o < a; o++)
      this.textures[o] = s.clone(), this.textures[o].isRenderTargetTexture = !0, this.textures[o].renderTarget = this;
    this._setTextureOptions(n), this.depthBuffer = n.depthBuffer, this.stencilBuffer = n.stencilBuffer, this.resolveDepthBuffer = n.resolveDepthBuffer, this.resolveStencilBuffer = n.resolveStencilBuffer, this._depthTexture = null, this.depthTexture = n.depthTexture, this.samples = n.samples, this.multiview = n.multiview;
  }
  _setTextureOptions(t = {}) {
    const e = {
      minFilter: yn,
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
      this.textures[e].source = new Yo(r);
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
class Pi extends Mh {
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
class Cl extends Ue {
  /**
   * Constructs a new data array texture.
   *
   * @param {?TypedArray} [data=null] - The buffer data.
   * @param {number} [width=1] - The width of the texture.
   * @param {number} [height=1] - The height of the texture.
   * @param {number} [depth=1] - The depth of the texture.
   */
  constructor(t = null, e = 1, n = 1, r = 1) {
    super(null), this.isDataArrayTexture = !0, this.image = { data: t, width: e, height: n, depth: r }, this.magFilter = Ke, this.minFilter = Ke, this.wrapR = Ai, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1, this.layerUpdates = /* @__PURE__ */ new Set();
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
class yh extends Ue {
  /**
   * Constructs a new data array texture.
   *
   * @param {?TypedArray} [data=null] - The buffer data.
   * @param {number} [width=1] - The width of the texture.
   * @param {number} [height=1] - The height of the texture.
   * @param {number} [depth=1] - The depth of the texture.
   */
  constructor(t = null, e = 1, n = 1, r = 1) {
    super(null), this.isData3DTexture = !0, this.image = { data: t, width: e, height: n, depth: r }, this.magFilter = Ke, this.minFilter = Ke, this.wrapR = Ai, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1;
  }
}
class Ui {
  /**
   * Constructs a new bounding box.
   *
   * @param {Vector3} [min=(Infinity,Infinity,Infinity)] - A vector representing the lower boundary of the box.
   * @param {Vector3} [max=(-Infinity,-Infinity,-Infinity)] - A vector representing the upper boundary of the box.
   */
  constructor(t = new X(1 / 0, 1 / 0, 1 / 0), e = new X(-1 / 0, -1 / 0, -1 / 0)) {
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
      this.expandByPoint(an.fromArray(t, e));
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
      this.expandByPoint(an.fromBufferAttribute(t, e));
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
    const n = an.copy(e).multiplyScalar(0.5);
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
          t.isMesh === !0 ? t.getVertexPosition(a, an) : an.fromBufferAttribute(s, a), an.applyMatrix4(t.matrixWorld), this.expandByPoint(an);
      else
        t.boundingBox !== void 0 ? (t.boundingBox === null && t.computeBoundingBox(), us.copy(t.boundingBox)) : (n.boundingBox === null && n.computeBoundingBox(), us.copy(n.boundingBox)), us.applyMatrix4(t.matrixWorld), this.union(us);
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
    return this.clampPoint(t.center, an), an.distanceToSquared(t.center) <= t.radius * t.radius;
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
    this.getCenter(wr), hs.subVectors(this.max, wr), Gi.subVectors(t.a, wr), Vi.subVectors(t.b, wr), Wi.subVectors(t.c, wr), qn.subVectors(Vi, Gi), Yn.subVectors(Wi, Vi), pi.subVectors(Gi, Wi);
    let e = [
      0,
      -qn.z,
      qn.y,
      0,
      -Yn.z,
      Yn.y,
      0,
      -pi.z,
      pi.y,
      qn.z,
      0,
      -qn.x,
      Yn.z,
      0,
      -Yn.x,
      pi.z,
      0,
      -pi.x,
      -qn.y,
      qn.x,
      0,
      -Yn.y,
      Yn.x,
      0,
      -pi.y,
      pi.x,
      0
    ];
    return !da(e, Gi, Vi, Wi, hs) || (e = [1, 0, 0, 0, 1, 0, 0, 0, 1], !da(e, Gi, Vi, Wi, hs)) ? !1 : (fs.crossVectors(qn, Yn), e = [fs.x, fs.y, fs.z], da(e, Gi, Vi, Wi, hs));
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
    return this.clampPoint(t, an).distanceTo(t);
  }
  /**
   * Returns a bounding sphere that encloses this bounding box.
   *
   * @param {Sphere} target - The target sphere that is used to store the method's result.
   * @return {Sphere} The bounding sphere that encloses this bounding box.
   */
  getBoundingSphere(t) {
    return this.isEmpty() ? t.makeEmpty() : (this.getCenter(t.center), t.radius = this.getSize(an).length() * 0.5), t;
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
    return this.isEmpty() ? this : (wn[0].set(this.min.x, this.min.y, this.min.z).applyMatrix4(t), wn[1].set(this.min.x, this.min.y, this.max.z).applyMatrix4(t), wn[2].set(this.min.x, this.max.y, this.min.z).applyMatrix4(t), wn[3].set(this.min.x, this.max.y, this.max.z).applyMatrix4(t), wn[4].set(this.max.x, this.min.y, this.min.z).applyMatrix4(t), wn[5].set(this.max.x, this.min.y, this.max.z).applyMatrix4(t), wn[6].set(this.max.x, this.max.y, this.min.z).applyMatrix4(t), wn[7].set(this.max.x, this.max.y, this.max.z).applyMatrix4(t), this.setFromPoints(wn), this);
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
const wn = [
  /* @__PURE__ */ new X(),
  /* @__PURE__ */ new X(),
  /* @__PURE__ */ new X(),
  /* @__PURE__ */ new X(),
  /* @__PURE__ */ new X(),
  /* @__PURE__ */ new X(),
  /* @__PURE__ */ new X(),
  /* @__PURE__ */ new X()
], an = /* @__PURE__ */ new X(), us = /* @__PURE__ */ new Ui(), Gi = /* @__PURE__ */ new X(), Vi = /* @__PURE__ */ new X(), Wi = /* @__PURE__ */ new X(), qn = /* @__PURE__ */ new X(), Yn = /* @__PURE__ */ new X(), pi = /* @__PURE__ */ new X(), wr = /* @__PURE__ */ new X(), hs = /* @__PURE__ */ new X(), fs = /* @__PURE__ */ new X(), mi = /* @__PURE__ */ new X();
function da(i, t, e, n, r) {
  for (let s = 0, a = i.length - 3; s <= a; s += 3) {
    mi.fromArray(i, s);
    const o = r.x * Math.abs(mi.x) + r.y * Math.abs(mi.y) + r.z * Math.abs(mi.z), c = t.dot(mi), l = e.dot(mi), u = n.dot(mi);
    if (Math.max(-Math.max(c, l, u), Math.min(c, l, u)) > o)
      return !1;
  }
  return !0;
}
const Sh = /* @__PURE__ */ new Ui(), Rr = /* @__PURE__ */ new X(), pa = /* @__PURE__ */ new X();
class rs {
  /**
   * Constructs a new sphere.
   *
   * @param {Vector3} [center=(0,0,0)] - The center of the sphere
   * @param {number} [radius=-1] - The radius of the sphere.
   */
  constructor(t = new X(), e = -1) {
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
    e !== void 0 ? n.copy(e) : Sh.setFromPoints(t).getCenter(n);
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
    Rr.subVectors(t, this.center);
    const e = Rr.lengthSq();
    if (e > this.radius * this.radius) {
      const n = Math.sqrt(e), r = (n - this.radius) * 0.5;
      this.center.addScaledVector(Rr, r / n), this.radius += r;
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
    return t.isEmpty() ? this : this.isEmpty() ? (this.copy(t), this) : (this.center.equals(t.center) === !0 ? this.radius = Math.max(this.radius, t.radius) : (pa.subVectors(t.center, this.center).setLength(t.radius), this.expandByPoint(Rr.copy(t.center).add(pa)), this.expandByPoint(Rr.copy(t.center).sub(pa))), this);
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
const Rn = /* @__PURE__ */ new X(), ma = /* @__PURE__ */ new X(), ds = /* @__PURE__ */ new X(), $n = /* @__PURE__ */ new X(), ga = /* @__PURE__ */ new X(), ps = /* @__PURE__ */ new X(), _a = /* @__PURE__ */ new X();
class Eh {
  /**
   * Constructs a new ray.
   *
   * @param {Vector3} [origin=(0,0,0)] - The origin of the ray.
   * @param {Vector3} [direction=(0,0,-1)] - The (normalized) direction of the ray.
   */
  constructor(t = new X(), e = new X(0, 0, -1)) {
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
    return this.origin.copy(this.at(t, Rn)), this;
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
    const e = Rn.subVectors(t, this.origin).dot(this.direction);
    return e < 0 ? this.origin.distanceToSquared(t) : (Rn.copy(this.origin).addScaledVector(this.direction, e), Rn.distanceToSquared(t));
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
    ma.copy(t).add(e).multiplyScalar(0.5), ds.copy(e).sub(t).normalize(), $n.copy(this.origin).sub(ma);
    const s = t.distanceTo(e) * 0.5, a = -this.direction.dot(ds), o = $n.dot(this.direction), c = -$n.dot(ds), l = $n.lengthSq(), u = Math.abs(1 - a * a);
    let d, p, f, g;
    if (u > 0)
      if (d = a * c - o, p = a * o - c, g = s * u, d >= 0)
        if (p >= -g)
          if (p <= g) {
            const M = 1 / u;
            d *= M, p *= M, f = d * (d + a * p + 2 * o) + p * (a * d + p + 2 * c) + l;
          } else
            p = s, d = Math.max(0, -(a * p + o)), f = -d * d + p * (p + 2 * c) + l;
        else
          p = -s, d = Math.max(0, -(a * p + o)), f = -d * d + p * (p + 2 * c) + l;
      else
        p <= -g ? (d = Math.max(0, -(-a * s + o)), p = d > 0 ? -s : Math.min(Math.max(-s, -c), s), f = -d * d + p * (p + 2 * c) + l) : p <= g ? (d = 0, p = Math.min(Math.max(-s, -c), s), f = p * (p + 2 * c) + l) : (d = Math.max(0, -(a * s + o)), p = d > 0 ? s : Math.min(Math.max(-s, -c), s), f = -d * d + p * (p + 2 * c) + l);
    else
      p = a > 0 ? -s : s, d = Math.max(0, -(a * p + o)), f = -d * d + p * (p + 2 * c) + l;
    return n && n.copy(this.origin).addScaledVector(this.direction, d), r && r.copy(ma).addScaledVector(ds, p), f;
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
    Rn.subVectors(t.center, this.origin);
    const n = Rn.dot(this.direction), r = Rn.dot(Rn) - n * n, s = t.radius * t.radius;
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
    const l = 1 / this.direction.x, u = 1 / this.direction.y, d = 1 / this.direction.z, p = this.origin;
    return l >= 0 ? (n = (t.min.x - p.x) * l, r = (t.max.x - p.x) * l) : (n = (t.max.x - p.x) * l, r = (t.min.x - p.x) * l), u >= 0 ? (s = (t.min.y - p.y) * u, a = (t.max.y - p.y) * u) : (s = (t.max.y - p.y) * u, a = (t.min.y - p.y) * u), n > a || s > r || ((s > n || isNaN(n)) && (n = s), (a < r || isNaN(r)) && (r = a), d >= 0 ? (o = (t.min.z - p.z) * d, c = (t.max.z - p.z) * d) : (o = (t.max.z - p.z) * d, c = (t.min.z - p.z) * d), n > c || o > r) || ((o > n || n !== n) && (n = o), (c < r || r !== r) && (r = c), r < 0) ? null : this.at(n >= 0 ? n : r, e);
  }
  /**
   * Returns `true` if this ray intersects with the given box.
   *
   * @param {Box3} box - The box to intersect.
   * @return {boolean} Whether this ray intersects with the given box or not.
   */
  intersectsBox(t) {
    return this.intersectBox(t, Rn) !== null;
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
    ga.subVectors(e, t), ps.subVectors(n, t), _a.crossVectors(ga, ps);
    let a = this.direction.dot(_a), o;
    if (a > 0) {
      if (r) return null;
      o = 1;
    } else if (a < 0)
      o = -1, a = -a;
    else
      return null;
    $n.subVectors(this.origin, t);
    const c = o * this.direction.dot(ps.crossVectors($n, ps));
    if (c < 0)
      return null;
    const l = o * this.direction.dot(ga.cross($n));
    if (l < 0 || c + l > a)
      return null;
    const u = -o * $n.dot(_a);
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
class me {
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
  constructor(t, e, n, r, s, a, o, c, l, u, d, p, f, g, M, _) {
    me.prototype.isMatrix4 = !0, this.elements = [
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
    ], t !== void 0 && this.set(t, e, n, r, s, a, o, c, l, u, d, p, f, g, M, _);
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
  set(t, e, n, r, s, a, o, c, l, u, d, p, f, g, M, _) {
    const m = this.elements;
    return m[0] = t, m[4] = e, m[8] = n, m[12] = r, m[1] = s, m[5] = a, m[9] = o, m[13] = c, m[2] = l, m[6] = u, m[10] = d, m[14] = p, m[3] = f, m[7] = g, m[11] = M, m[15] = _, this;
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
    return new me().fromArray(this.elements);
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
    const e = this.elements, n = t.elements, r = 1 / Xi.setFromMatrixColumn(t, 0).length(), s = 1 / Xi.setFromMatrixColumn(t, 1).length(), a = 1 / Xi.setFromMatrixColumn(t, 2).length();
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
    const e = this.elements, n = t.x, r = t.y, s = t.z, a = Math.cos(n), o = Math.sin(n), c = Math.cos(r), l = Math.sin(r), u = Math.cos(s), d = Math.sin(s);
    if (t.order === "XYZ") {
      const p = a * u, f = a * d, g = o * u, M = o * d;
      e[0] = c * u, e[4] = -c * d, e[8] = l, e[1] = f + g * l, e[5] = p - M * l, e[9] = -o * c, e[2] = M - p * l, e[6] = g + f * l, e[10] = a * c;
    } else if (t.order === "YXZ") {
      const p = c * u, f = c * d, g = l * u, M = l * d;
      e[0] = p + M * o, e[4] = g * o - f, e[8] = a * l, e[1] = a * d, e[5] = a * u, e[9] = -o, e[2] = f * o - g, e[6] = M + p * o, e[10] = a * c;
    } else if (t.order === "ZXY") {
      const p = c * u, f = c * d, g = l * u, M = l * d;
      e[0] = p - M * o, e[4] = -a * d, e[8] = g + f * o, e[1] = f + g * o, e[5] = a * u, e[9] = M - p * o, e[2] = -a * l, e[6] = o, e[10] = a * c;
    } else if (t.order === "ZYX") {
      const p = a * u, f = a * d, g = o * u, M = o * d;
      e[0] = c * u, e[4] = g * l - f, e[8] = p * l + M, e[1] = c * d, e[5] = M * l + p, e[9] = f * l - g, e[2] = -l, e[6] = o * c, e[10] = a * c;
    } else if (t.order === "YZX") {
      const p = a * c, f = a * l, g = o * c, M = o * l;
      e[0] = c * u, e[4] = M - p * d, e[8] = g * d + f, e[1] = d, e[5] = a * u, e[9] = -o * u, e[2] = -l * u, e[6] = f * d + g, e[10] = p - M * d;
    } else if (t.order === "XZY") {
      const p = a * c, f = a * l, g = o * c, M = o * l;
      e[0] = c * u, e[4] = -d, e[8] = l * u, e[1] = p * d + M, e[5] = a * u, e[9] = f * d - g, e[2] = g * d - f, e[6] = o * u, e[10] = M * d + p;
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
    return this.compose(bh, t, Th);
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
    return Ye.subVectors(t, e), Ye.lengthSq() === 0 && (Ye.z = 1), Ye.normalize(), Kn.crossVectors(n, Ye), Kn.lengthSq() === 0 && (Math.abs(n.z) === 1 ? Ye.x += 1e-4 : Ye.z += 1e-4, Ye.normalize(), Kn.crossVectors(n, Ye)), Kn.normalize(), ms.crossVectors(Ye, Kn), r[0] = Kn.x, r[4] = ms.x, r[8] = Ye.x, r[1] = Kn.y, r[5] = ms.y, r[9] = Ye.y, r[2] = Kn.z, r[6] = ms.z, r[10] = Ye.z, this;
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
    const n = t.elements, r = e.elements, s = this.elements, a = n[0], o = n[4], c = n[8], l = n[12], u = n[1], d = n[5], p = n[9], f = n[13], g = n[2], M = n[6], _ = n[10], m = n[14], T = n[3], E = n[7], b = n[11], h = n[15], v = r[0], x = r[4], A = r[8], y = r[12], S = r[1], R = r[5], P = r[9], B = r[13], L = r[2], N = r[6], O = r[10], Y = r[14], D = r[3], k = r[7], F = r[11], z = r[15];
    return s[0] = a * v + o * S + c * L + l * D, s[4] = a * x + o * R + c * N + l * k, s[8] = a * A + o * P + c * O + l * F, s[12] = a * y + o * B + c * Y + l * z, s[1] = u * v + d * S + p * L + f * D, s[5] = u * x + d * R + p * N + f * k, s[9] = u * A + d * P + p * O + f * F, s[13] = u * y + d * B + p * Y + f * z, s[2] = g * v + M * S + _ * L + m * D, s[6] = g * x + M * R + _ * N + m * k, s[10] = g * A + M * P + _ * O + m * F, s[14] = g * y + M * B + _ * Y + m * z, s[3] = T * v + E * S + b * L + h * D, s[7] = T * x + E * R + b * N + h * k, s[11] = T * A + E * P + b * O + h * F, s[15] = T * y + E * B + b * Y + h * z, this;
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
    const t = this.elements, e = t[0], n = t[4], r = t[8], s = t[12], a = t[1], o = t[5], c = t[9], l = t[13], u = t[2], d = t[6], p = t[10], f = t[14], g = t[3], M = t[7], _ = t[11], m = t[15];
    return g * (+s * c * d - r * l * d - s * o * p + n * l * p + r * o * f - n * c * f) + M * (+e * c * f - e * l * p + s * a * p - r * a * f + r * l * u - s * c * u) + _ * (+e * l * d - e * o * f - s * a * d + n * a * f + s * o * u - n * l * u) + m * (-r * o * u - e * c * d + e * o * p + r * a * d - n * a * p + n * c * u);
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
    const t = this.elements, e = t[0], n = t[1], r = t[2], s = t[3], a = t[4], o = t[5], c = t[6], l = t[7], u = t[8], d = t[9], p = t[10], f = t[11], g = t[12], M = t[13], _ = t[14], m = t[15], T = d * _ * l - M * p * l + M * c * f - o * _ * f - d * c * m + o * p * m, E = g * p * l - u * _ * l - g * c * f + a * _ * f + u * c * m - a * p * m, b = u * M * l - g * d * l + g * o * f - a * M * f - u * o * m + a * d * m, h = g * d * c - u * M * c - g * o * p + a * M * p + u * o * _ - a * d * _, v = e * T + n * E + r * b + s * h;
    if (v === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    const x = 1 / v;
    return t[0] = T * x, t[1] = (M * p * s - d * _ * s - M * r * f + n * _ * f + d * r * m - n * p * m) * x, t[2] = (o * _ * s - M * c * s + M * r * l - n * _ * l - o * r * m + n * c * m) * x, t[3] = (d * c * s - o * p * s - d * r * l + n * p * l + o * r * f - n * c * f) * x, t[4] = E * x, t[5] = (u * _ * s - g * p * s + g * r * f - e * _ * f - u * r * m + e * p * m) * x, t[6] = (g * c * s - a * _ * s - g * r * l + e * _ * l + a * r * m - e * c * m) * x, t[7] = (a * p * s - u * c * s + u * r * l - e * p * l - a * r * f + e * c * f) * x, t[8] = b * x, t[9] = (g * d * s - u * M * s - g * n * f + e * M * f + u * n * m - e * d * m) * x, t[10] = (a * M * s - g * o * s + g * n * l - e * M * l - a * n * m + e * o * m) * x, t[11] = (u * o * s - a * d * s - u * n * l + e * d * l + a * n * f - e * o * f) * x, t[12] = h * x, t[13] = (u * M * r - g * d * r + g * n * p - e * M * p - u * n * _ + e * d * _) * x, t[14] = (g * o * r - a * M * r - g * n * c + e * M * c + a * n * _ - e * o * _) * x, t[15] = (a * d * r - u * o * r + u * n * c - e * d * c - a * n * p + e * o * p) * x, this;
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
    const r = this.elements, s = e._x, a = e._y, o = e._z, c = e._w, l = s + s, u = a + a, d = o + o, p = s * l, f = s * u, g = s * d, M = a * u, _ = a * d, m = o * d, T = c * l, E = c * u, b = c * d, h = n.x, v = n.y, x = n.z;
    return r[0] = (1 - (M + m)) * h, r[1] = (f + b) * h, r[2] = (g - E) * h, r[3] = 0, r[4] = (f - b) * v, r[5] = (1 - (p + m)) * v, r[6] = (_ + T) * v, r[7] = 0, r[8] = (g + E) * x, r[9] = (_ - T) * x, r[10] = (1 - (p + M)) * x, r[11] = 0, r[12] = t.x, r[13] = t.y, r[14] = t.z, r[15] = 1, this;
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
    let s = Xi.set(r[0], r[1], r[2]).length();
    const a = Xi.set(r[4], r[5], r[6]).length(), o = Xi.set(r[8], r[9], r[10]).length();
    this.determinant() < 0 && (s = -s), t.x = r[12], t.y = r[13], t.z = r[14], on.copy(this);
    const l = 1 / s, u = 1 / a, d = 1 / o;
    return on.elements[0] *= l, on.elements[1] *= l, on.elements[2] *= l, on.elements[4] *= u, on.elements[5] *= u, on.elements[6] *= u, on.elements[8] *= d, on.elements[9] *= d, on.elements[10] *= d, e.setFromRotationMatrix(on), n.x = s, n.y = a, n.z = o, this;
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
  makePerspective(t, e, n, r, s, a, o = En, c = !1) {
    const l = this.elements, u = 2 * s / (e - t), d = 2 * s / (n - r), p = (e + t) / (e - t), f = (n + r) / (n - r);
    let g, M;
    if (c)
      g = s / (a - s), M = a * s / (a - s);
    else if (o === En)
      g = -(a + s) / (a - s), M = -2 * a * s / (a - s);
    else if (o === Vs)
      g = -a / (a - s), M = -a * s / (a - s);
    else
      throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: " + o);
    return l[0] = u, l[4] = 0, l[8] = p, l[12] = 0, l[1] = 0, l[5] = d, l[9] = f, l[13] = 0, l[2] = 0, l[6] = 0, l[10] = g, l[14] = M, l[3] = 0, l[7] = 0, l[11] = -1, l[15] = 0, this;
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
  makeOrthographic(t, e, n, r, s, a, o = En, c = !1) {
    const l = this.elements, u = 2 / (e - t), d = 2 / (n - r), p = -(e + t) / (e - t), f = -(n + r) / (n - r);
    let g, M;
    if (c)
      g = 1 / (a - s), M = a / (a - s);
    else if (o === En)
      g = -2 / (a - s), M = -(a + s) / (a - s);
    else if (o === Vs)
      g = -1 / (a - s), M = -s / (a - s);
    else
      throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: " + o);
    return l[0] = u, l[4] = 0, l[8] = 0, l[12] = p, l[1] = 0, l[5] = d, l[9] = 0, l[13] = f, l[2] = 0, l[6] = 0, l[10] = g, l[14] = M, l[3] = 0, l[7] = 0, l[11] = 0, l[15] = 1, this;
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
const Xi = /* @__PURE__ */ new X(), on = /* @__PURE__ */ new me(), bh = /* @__PURE__ */ new X(0, 0, 0), Th = /* @__PURE__ */ new X(1, 1, 1), Kn = /* @__PURE__ */ new X(), ms = /* @__PURE__ */ new X(), Ye = /* @__PURE__ */ new X(), _c = /* @__PURE__ */ new me(), vc = /* @__PURE__ */ new is();
class Hn {
  /**
   * Constructs a new euler instance.
   *
   * @param {number} [x=0] - The angle of the x axis in radians.
   * @param {number} [y=0] - The angle of the y axis in radians.
   * @param {number} [z=0] - The angle of the z axis in radians.
   * @param {string} [order=Euler.DEFAULT_ORDER] - A string representing the order that the rotations are applied.
   */
  constructor(t = 0, e = 0, n = 0, r = Hn.DEFAULT_ORDER) {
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
    const r = t.elements, s = r[0], a = r[4], o = r[8], c = r[1], l = r[5], u = r[9], d = r[2], p = r[6], f = r[10];
    switch (e) {
      case "XYZ":
        this._y = Math.asin(Qt(o, -1, 1)), Math.abs(o) < 0.9999999 ? (this._x = Math.atan2(-u, f), this._z = Math.atan2(-a, s)) : (this._x = Math.atan2(p, l), this._z = 0);
        break;
      case "YXZ":
        this._x = Math.asin(-Qt(u, -1, 1)), Math.abs(u) < 0.9999999 ? (this._y = Math.atan2(o, f), this._z = Math.atan2(c, l)) : (this._y = Math.atan2(-d, s), this._z = 0);
        break;
      case "ZXY":
        this._x = Math.asin(Qt(p, -1, 1)), Math.abs(p) < 0.9999999 ? (this._y = Math.atan2(-d, f), this._z = Math.atan2(-a, l)) : (this._y = 0, this._z = Math.atan2(c, s));
        break;
      case "ZYX":
        this._y = Math.asin(-Qt(d, -1, 1)), Math.abs(d) < 0.9999999 ? (this._x = Math.atan2(p, f), this._z = Math.atan2(c, s)) : (this._x = 0, this._z = Math.atan2(-a, l));
        break;
      case "YZX":
        this._z = Math.asin(Qt(c, -1, 1)), Math.abs(c) < 0.9999999 ? (this._x = Math.atan2(-u, l), this._y = Math.atan2(-d, s)) : (this._x = 0, this._y = Math.atan2(o, f));
        break;
      case "XZY":
        this._z = Math.asin(-Qt(a, -1, 1)), Math.abs(a) < 0.9999999 ? (this._x = Math.atan2(p, l), this._y = Math.atan2(o, s)) : (this._x = Math.atan2(-u, f), this._y = 0);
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
    return _c.makeRotationFromQuaternion(t), this.setFromRotationMatrix(_c, e, n);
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
    return vc.setFromEuler(this), this.setFromQuaternion(vc, t);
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
Hn.DEFAULT_ORDER = "XYZ";
class Pl {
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
let Ah = 0;
const xc = /* @__PURE__ */ new X(), qi = /* @__PURE__ */ new is(), Cn = /* @__PURE__ */ new me(), gs = /* @__PURE__ */ new X(), Cr = /* @__PURE__ */ new X(), wh = /* @__PURE__ */ new X(), Rh = /* @__PURE__ */ new is(), Mc = /* @__PURE__ */ new X(1, 0, 0), yc = /* @__PURE__ */ new X(0, 1, 0), Sc = /* @__PURE__ */ new X(0, 0, 1), Ec = { type: "added" }, Ch = { type: "removed" }, Yi = { type: "childadded", child: null }, va = { type: "childremoved", child: null };
class We extends vr {
  /**
   * Constructs a new 3D object.
   */
  constructor() {
    super(), this.isObject3D = !0, Object.defineProperty(this, "id", { value: Ah++ }), this.uuid = ns(), this.name = "", this.type = "Object3D", this.parent = null, this.children = [], this.up = We.DEFAULT_UP.clone();
    const t = new X(), e = new Hn(), n = new is(), r = new X(1, 1, 1);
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
        value: new me()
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
    }), this.matrix = new me(), this.matrixWorld = new me(), this.matrixAutoUpdate = We.DEFAULT_MATRIX_AUTO_UPDATE, this.matrixWorldAutoUpdate = We.DEFAULT_MATRIX_WORLD_AUTO_UPDATE, this.matrixWorldNeedsUpdate = !1, this.layers = new Pl(), this.visible = !0, this.castShadow = !1, this.receiveShadow = !1, this.frustumCulled = !0, this.renderOrder = 0, this.animations = [], this.customDepthMaterial = void 0, this.customDistanceMaterial = void 0, this.userData = {};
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
    return qi.setFromAxisAngle(t, e), this.quaternion.multiply(qi), this;
  }
  /**
   * Rotates the 3D object along an axis in world space.
   *
   * @param {Vector3} axis - The (normalized) axis vector.
   * @param {number} angle - The angle in radians.
   * @return {Object3D} A reference to this instance.
   */
  rotateOnWorldAxis(t, e) {
    return qi.setFromAxisAngle(t, e), this.quaternion.premultiply(qi), this;
  }
  /**
   * Rotates the 3D object around its X axis in local space.
   *
   * @param {number} angle - The angle in radians.
   * @return {Object3D} A reference to this instance.
   */
  rotateX(t) {
    return this.rotateOnAxis(Mc, t);
  }
  /**
   * Rotates the 3D object around its Y axis in local space.
   *
   * @param {number} angle - The angle in radians.
   * @return {Object3D} A reference to this instance.
   */
  rotateY(t) {
    return this.rotateOnAxis(yc, t);
  }
  /**
   * Rotates the 3D object around its Z axis in local space.
   *
   * @param {number} angle - The angle in radians.
   * @return {Object3D} A reference to this instance.
   */
  rotateZ(t) {
    return this.rotateOnAxis(Sc, t);
  }
  /**
   * Translate the 3D object by a distance along the given axis in local space.
   *
   * @param {Vector3} axis - The (normalized) axis vector.
   * @param {number} distance - The distance in world units.
   * @return {Object3D} A reference to this instance.
   */
  translateOnAxis(t, e) {
    return xc.copy(t).applyQuaternion(this.quaternion), this.position.add(xc.multiplyScalar(e)), this;
  }
  /**
   * Translate the 3D object by a distance along its X-axis in local space.
   *
   * @param {number} distance - The distance in world units.
   * @return {Object3D} A reference to this instance.
   */
  translateX(t) {
    return this.translateOnAxis(Mc, t);
  }
  /**
   * Translate the 3D object by a distance along its Y-axis in local space.
   *
   * @param {number} distance - The distance in world units.
   * @return {Object3D} A reference to this instance.
   */
  translateY(t) {
    return this.translateOnAxis(yc, t);
  }
  /**
   * Translate the 3D object by a distance along its Z-axis in local space.
   *
   * @param {number} distance - The distance in world units.
   * @return {Object3D} A reference to this instance.
   */
  translateZ(t) {
    return this.translateOnAxis(Sc, t);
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
    return this.updateWorldMatrix(!0, !1), t.applyMatrix4(Cn.copy(this.matrixWorld).invert());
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
    t.isVector3 ? gs.copy(t) : gs.set(t, e, n);
    const r = this.parent;
    this.updateWorldMatrix(!0, !1), Cr.setFromMatrixPosition(this.matrixWorld), this.isCamera || this.isLight ? Cn.lookAt(Cr, gs, this.up) : Cn.lookAt(gs, Cr, this.up), this.quaternion.setFromRotationMatrix(Cn), r && (Cn.extractRotation(r.matrixWorld), qi.setFromRotationMatrix(Cn), this.quaternion.premultiply(qi.invert()));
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
    return t === this ? (console.error("THREE.Object3D.add: object can't be added as a child of itself.", t), this) : (t && t.isObject3D ? (t.removeFromParent(), t.parent = this, this.children.push(t), t.dispatchEvent(Ec), Yi.child = t, this.dispatchEvent(Yi), Yi.child = null) : console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.", t), this);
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
    return e !== -1 && (t.parent = null, this.children.splice(e, 1), t.dispatchEvent(Ch), va.child = t, this.dispatchEvent(va), va.child = null), this;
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
    return this.updateWorldMatrix(!0, !1), Cn.copy(this.matrixWorld).invert(), t.parent !== null && (t.parent.updateWorldMatrix(!0, !1), Cn.multiply(t.parent.matrixWorld)), t.applyMatrix4(Cn), t.removeFromParent(), t.parent = this, this.children.push(t), t.updateWorldMatrix(!1, !0), t.dispatchEvent(Ec), Yi.child = t, this.dispatchEvent(Yi), Yi.child = null, this;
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
    return this.updateWorldMatrix(!0, !1), this.matrixWorld.decompose(Cr, t, wh), t;
  }
  /**
   * Returns a vector representing the scale of the 3D object in world space.
   *
   * @param {Vector3} target - The target vector the result is stored to.
   * @return {Vector3} The 3D object's scale in world space.
   */
  getWorldScale(t) {
    return this.updateWorldMatrix(!0, !1), this.matrixWorld.decompose(Cr, Rh, t), t;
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
            const d = c[l];
            s(t.shapes, d);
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
      const o = a(t.geometries), c = a(t.materials), l = a(t.textures), u = a(t.images), d = a(t.shapes), p = a(t.skeletons), f = a(t.animations), g = a(t.nodes);
      o.length > 0 && (n.geometries = o), c.length > 0 && (n.materials = c), l.length > 0 && (n.textures = l), u.length > 0 && (n.images = u), d.length > 0 && (n.shapes = d), p.length > 0 && (n.skeletons = p), f.length > 0 && (n.animations = f), g.length > 0 && (n.nodes = g);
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
We.DEFAULT_UP = /* @__PURE__ */ new X(0, 1, 0);
We.DEFAULT_MATRIX_AUTO_UPDATE = !0;
We.DEFAULT_MATRIX_WORLD_AUTO_UPDATE = !0;
const cn = /* @__PURE__ */ new X(), Pn = /* @__PURE__ */ new X(), xa = /* @__PURE__ */ new X(), Ln = /* @__PURE__ */ new X(), $i = /* @__PURE__ */ new X(), Ki = /* @__PURE__ */ new X(), bc = /* @__PURE__ */ new X(), Ma = /* @__PURE__ */ new X(), ya = /* @__PURE__ */ new X(), Sa = /* @__PURE__ */ new X(), Ea = /* @__PURE__ */ new ve(), ba = /* @__PURE__ */ new ve(), Ta = /* @__PURE__ */ new ve();
class mn {
  /**
   * Constructs a new triangle.
   *
   * @param {Vector3} [a=(0,0,0)] - The first corner of the triangle.
   * @param {Vector3} [b=(0,0,0)] - The second corner of the triangle.
   * @param {Vector3} [c=(0,0,0)] - The third corner of the triangle.
   */
  constructor(t = new X(), e = new X(), n = new X()) {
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
    r.subVectors(n, e), cn.subVectors(t, e), r.cross(cn);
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
    cn.subVectors(r, e), Pn.subVectors(n, e), xa.subVectors(t, e);
    const a = cn.dot(cn), o = cn.dot(Pn), c = cn.dot(xa), l = Pn.dot(Pn), u = Pn.dot(xa), d = a * l - o * o;
    if (d === 0)
      return s.set(0, 0, 0), null;
    const p = 1 / d, f = (l * c - o * u) * p, g = (a * u - o * c) * p;
    return s.set(1 - f - g, g, f);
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
    return this.getBarycoord(t, e, n, r, Ln) === null ? !1 : Ln.x >= 0 && Ln.y >= 0 && Ln.x + Ln.y <= 1;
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
    return this.getBarycoord(t, e, n, r, Ln) === null ? (c.x = 0, c.y = 0, "z" in c && (c.z = 0), "w" in c && (c.w = 0), null) : (c.setScalar(0), c.addScaledVector(s, Ln.x), c.addScaledVector(a, Ln.y), c.addScaledVector(o, Ln.z), c);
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
    return Ea.setScalar(0), ba.setScalar(0), Ta.setScalar(0), Ea.fromBufferAttribute(t, e), ba.fromBufferAttribute(t, n), Ta.fromBufferAttribute(t, r), a.setScalar(0), a.addScaledVector(Ea, s.x), a.addScaledVector(ba, s.y), a.addScaledVector(Ta, s.z), a;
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
    return cn.subVectors(n, e), Pn.subVectors(t, e), cn.cross(Pn).dot(r) < 0;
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
    return cn.subVectors(this.c, this.b), Pn.subVectors(this.a, this.b), cn.cross(Pn).length() * 0.5;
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
    return mn.getNormal(this.a, this.b, this.c, t);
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
    return mn.getBarycoord(t, this.a, this.b, this.c, e);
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
    return mn.getInterpolation(t, this.a, this.b, this.c, e, n, r, s);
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
    return mn.containsPoint(t, this.a, this.b, this.c);
  }
  /**
   * Returns `true` if the triangle is oriented towards the given direction.
   *
   * @param {Vector3} direction - The (normalized) direction vector.
   * @return {boolean} Whether the triangle is oriented towards the given direction or not.
   */
  isFrontFacing(t) {
    return mn.isFrontFacing(this.a, this.b, this.c, t);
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
    $i.subVectors(r, n), Ki.subVectors(s, n), Ma.subVectors(t, n);
    const c = $i.dot(Ma), l = Ki.dot(Ma);
    if (c <= 0 && l <= 0)
      return e.copy(n);
    ya.subVectors(t, r);
    const u = $i.dot(ya), d = Ki.dot(ya);
    if (u >= 0 && d <= u)
      return e.copy(r);
    const p = c * d - u * l;
    if (p <= 0 && c >= 0 && u <= 0)
      return a = c / (c - u), e.copy(n).addScaledVector($i, a);
    Sa.subVectors(t, s);
    const f = $i.dot(Sa), g = Ki.dot(Sa);
    if (g >= 0 && f <= g)
      return e.copy(s);
    const M = f * l - c * g;
    if (M <= 0 && l >= 0 && g <= 0)
      return o = l / (l - g), e.copy(n).addScaledVector(Ki, o);
    const _ = u * g - f * d;
    if (_ <= 0 && d - u >= 0 && f - g >= 0)
      return bc.subVectors(s, r), o = (d - u) / (d - u + (f - g)), e.copy(r).addScaledVector(bc, o);
    const m = 1 / (_ + M + p);
    return a = M * m, o = p * m, e.copy(n).addScaledVector($i, a).addScaledVector(Ki, o);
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
const Ll = {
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
}, Zn = { h: 0, s: 0, l: 0 }, _s = { h: 0, s: 0, l: 0 };
function Aa(i, t, e) {
  return e < 0 && (e += 1), e > 1 && (e -= 1), e < 1 / 6 ? i + (t - i) * 6 * e : e < 1 / 2 ? t : e < 2 / 3 ? i + (t - i) * 6 * (2 / 3 - e) : i;
}
class jt {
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
    return t = Math.floor(t), this.r = (t >> 16 & 255) / 255, this.g = (t >> 8 & 255) / 255, this.b = (t & 255) / 255, re.colorSpaceToWorking(this, e), this;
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
  setRGB(t, e, n, r = re.workingColorSpace) {
    return this.r = t, this.g = e, this.b = n, re.colorSpaceToWorking(this, r), this;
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
  setHSL(t, e, n, r = re.workingColorSpace) {
    if (t = dh(t, 1), e = Qt(e, 0, 1), n = Qt(n, 0, 1), e === 0)
      this.r = this.g = this.b = n;
    else {
      const s = n <= 0.5 ? n * (1 + e) : n + e - n * e, a = 2 * n - s;
      this.r = Aa(a, s, t + 1 / 3), this.g = Aa(a, s, t), this.b = Aa(a, s, t - 1 / 3);
    }
    return re.colorSpaceToWorking(this, r), this;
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
    const n = Ll[t.toLowerCase()];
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
    return this.r = zn(t.r), this.g = zn(t.g), this.b = zn(t.b), this;
  }
  /**
   * Copies the given color into this color, and then converts this color from
   * `LinearSRGBColorSpace` to `SRGBColorSpace`.
   *
   * @param {Color} color - The color to copy/convert.
   * @return {Color} A reference to this color.
   */
  copyLinearToSRGB(t) {
    return this.r = or(t.r), this.g = or(t.g), this.b = or(t.b), this;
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
    return re.workingToColorSpace(De.copy(this), t), Math.round(Qt(De.r * 255, 0, 255)) * 65536 + Math.round(Qt(De.g * 255, 0, 255)) * 256 + Math.round(Qt(De.b * 255, 0, 255));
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
  getHSL(t, e = re.workingColorSpace) {
    re.workingToColorSpace(De.copy(this), e);
    const n = De.r, r = De.g, s = De.b, a = Math.max(n, r, s), o = Math.min(n, r, s);
    let c, l;
    const u = (o + a) / 2;
    if (o === a)
      c = 0, l = 0;
    else {
      const d = a - o;
      switch (l = u <= 0.5 ? d / (a + o) : d / (2 - a - o), a) {
        case n:
          c = (r - s) / d + (r < s ? 6 : 0);
          break;
        case r:
          c = (s - n) / d + 2;
          break;
        case s:
          c = (n - r) / d + 4;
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
  getRGB(t, e = re.workingColorSpace) {
    return re.workingToColorSpace(De.copy(this), e), t.r = De.r, t.g = De.g, t.b = De.b, t;
  }
  /**
   * Returns the value of this color as a CSS style string. Example: `rgb(255,0,0)`.
   *
   * @param {string} [colorSpace=SRGBColorSpace] - The color space.
   * @return {string} The CSS representation of this color.
   */
  getStyle(t = ke) {
    re.workingToColorSpace(De.copy(this), t);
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
    return this.getHSL(Zn), this.setHSL(Zn.h + t, Zn.s + e, Zn.l + n);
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
    this.getHSL(Zn), t.getHSL(_s);
    const n = ca(Zn.h, _s.h, e), r = ca(Zn.s, _s.s, e), s = ca(Zn.l, _s.l, e);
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
const De = /* @__PURE__ */ new jt();
jt.NAMES = Ll;
let Ph = 0;
class Zs extends vr {
  /**
   * Constructs a new material.
   */
  constructor() {
    super(), this.isMaterial = !0, Object.defineProperty(this, "id", { value: Ph++ }), this.uuid = ns(), this.name = "", this.type = "Material", this.blending = ar, this.side = ci, this.vertexColors = !1, this.opacity = 1, this.transparent = !1, this.alphaHash = !1, this.blendSrc = Wa, this.blendDst = Xa, this.blendEquation = bi, this.blendSrcAlpha = null, this.blendDstAlpha = null, this.blendEquationAlpha = null, this.blendColor = new jt(0, 0, 0), this.blendAlpha = 0, this.depthFunc = cr, this.depthTest = !0, this.depthWrite = !0, this.stencilWriteMask = 255, this.stencilFunc = uc, this.stencilRef = 0, this.stencilFuncMask = 255, this.stencilFail = ki, this.stencilZFail = ki, this.stencilZPass = ki, this.stencilWrite = !1, this.clippingPlanes = null, this.clipIntersection = !1, this.clipShadows = !1, this.shadowSide = null, this.colorWrite = !0, this.precision = null, this.polygonOffset = !1, this.polygonOffsetFactor = 0, this.polygonOffsetUnits = 0, this.dithering = !1, this.alphaToCoverage = !1, this.premultipliedAlpha = !1, this.forceSinglePass = !1, this.allowOverride = !0, this.visible = !0, this.toneMapped = !0, this.userData = {}, this.version = 0, this._alphaTest = 0;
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
    n.uuid = this.uuid, n.type = this.type, this.name !== "" && (n.name = this.name), this.color && this.color.isColor && (n.color = this.color.getHex()), this.roughness !== void 0 && (n.roughness = this.roughness), this.metalness !== void 0 && (n.metalness = this.metalness), this.sheen !== void 0 && (n.sheen = this.sheen), this.sheenColor && this.sheenColor.isColor && (n.sheenColor = this.sheenColor.getHex()), this.sheenRoughness !== void 0 && (n.sheenRoughness = this.sheenRoughness), this.emissive && this.emissive.isColor && (n.emissive = this.emissive.getHex()), this.emissiveIntensity !== void 0 && this.emissiveIntensity !== 1 && (n.emissiveIntensity = this.emissiveIntensity), this.specular && this.specular.isColor && (n.specular = this.specular.getHex()), this.specularIntensity !== void 0 && (n.specularIntensity = this.specularIntensity), this.specularColor && this.specularColor.isColor && (n.specularColor = this.specularColor.getHex()), this.shininess !== void 0 && (n.shininess = this.shininess), this.clearcoat !== void 0 && (n.clearcoat = this.clearcoat), this.clearcoatRoughness !== void 0 && (n.clearcoatRoughness = this.clearcoatRoughness), this.clearcoatMap && this.clearcoatMap.isTexture && (n.clearcoatMap = this.clearcoatMap.toJSON(t).uuid), this.clearcoatRoughnessMap && this.clearcoatRoughnessMap.isTexture && (n.clearcoatRoughnessMap = this.clearcoatRoughnessMap.toJSON(t).uuid), this.clearcoatNormalMap && this.clearcoatNormalMap.isTexture && (n.clearcoatNormalMap = this.clearcoatNormalMap.toJSON(t).uuid, n.clearcoatNormalScale = this.clearcoatNormalScale.toArray()), this.sheenColorMap && this.sheenColorMap.isTexture && (n.sheenColorMap = this.sheenColorMap.toJSON(t).uuid), this.sheenRoughnessMap && this.sheenRoughnessMap.isTexture && (n.sheenRoughnessMap = this.sheenRoughnessMap.toJSON(t).uuid), this.dispersion !== void 0 && (n.dispersion = this.dispersion), this.iridescence !== void 0 && (n.iridescence = this.iridescence), this.iridescenceIOR !== void 0 && (n.iridescenceIOR = this.iridescenceIOR), this.iridescenceThicknessRange !== void 0 && (n.iridescenceThicknessRange = this.iridescenceThicknessRange), this.iridescenceMap && this.iridescenceMap.isTexture && (n.iridescenceMap = this.iridescenceMap.toJSON(t).uuid), this.iridescenceThicknessMap && this.iridescenceThicknessMap.isTexture && (n.iridescenceThicknessMap = this.iridescenceThicknessMap.toJSON(t).uuid), this.anisotropy !== void 0 && (n.anisotropy = this.anisotropy), this.anisotropyRotation !== void 0 && (n.anisotropyRotation = this.anisotropyRotation), this.anisotropyMap && this.anisotropyMap.isTexture && (n.anisotropyMap = this.anisotropyMap.toJSON(t).uuid), this.map && this.map.isTexture && (n.map = this.map.toJSON(t).uuid), this.matcap && this.matcap.isTexture && (n.matcap = this.matcap.toJSON(t).uuid), this.alphaMap && this.alphaMap.isTexture && (n.alphaMap = this.alphaMap.toJSON(t).uuid), this.lightMap && this.lightMap.isTexture && (n.lightMap = this.lightMap.toJSON(t).uuid, n.lightMapIntensity = this.lightMapIntensity), this.aoMap && this.aoMap.isTexture && (n.aoMap = this.aoMap.toJSON(t).uuid, n.aoMapIntensity = this.aoMapIntensity), this.bumpMap && this.bumpMap.isTexture && (n.bumpMap = this.bumpMap.toJSON(t).uuid, n.bumpScale = this.bumpScale), this.normalMap && this.normalMap.isTexture && (n.normalMap = this.normalMap.toJSON(t).uuid, n.normalMapType = this.normalMapType, n.normalScale = this.normalScale.toArray()), this.displacementMap && this.displacementMap.isTexture && (n.displacementMap = this.displacementMap.toJSON(t).uuid, n.displacementScale = this.displacementScale, n.displacementBias = this.displacementBias), this.roughnessMap && this.roughnessMap.isTexture && (n.roughnessMap = this.roughnessMap.toJSON(t).uuid), this.metalnessMap && this.metalnessMap.isTexture && (n.metalnessMap = this.metalnessMap.toJSON(t).uuid), this.emissiveMap && this.emissiveMap.isTexture && (n.emissiveMap = this.emissiveMap.toJSON(t).uuid), this.specularMap && this.specularMap.isTexture && (n.specularMap = this.specularMap.toJSON(t).uuid), this.specularIntensityMap && this.specularIntensityMap.isTexture && (n.specularIntensityMap = this.specularIntensityMap.toJSON(t).uuid), this.specularColorMap && this.specularColorMap.isTexture && (n.specularColorMap = this.specularColorMap.toJSON(t).uuid), this.envMap && this.envMap.isTexture && (n.envMap = this.envMap.toJSON(t).uuid, this.combine !== void 0 && (n.combine = this.combine)), this.envMapRotation !== void 0 && (n.envMapRotation = this.envMapRotation.toArray()), this.envMapIntensity !== void 0 && (n.envMapIntensity = this.envMapIntensity), this.reflectivity !== void 0 && (n.reflectivity = this.reflectivity), this.refractionRatio !== void 0 && (n.refractionRatio = this.refractionRatio), this.gradientMap && this.gradientMap.isTexture && (n.gradientMap = this.gradientMap.toJSON(t).uuid), this.transmission !== void 0 && (n.transmission = this.transmission), this.transmissionMap && this.transmissionMap.isTexture && (n.transmissionMap = this.transmissionMap.toJSON(t).uuid), this.thickness !== void 0 && (n.thickness = this.thickness), this.thicknessMap && this.thicknessMap.isTexture && (n.thicknessMap = this.thicknessMap.toJSON(t).uuid), this.attenuationDistance !== void 0 && this.attenuationDistance !== 1 / 0 && (n.attenuationDistance = this.attenuationDistance), this.attenuationColor !== void 0 && (n.attenuationColor = this.attenuationColor.getHex()), this.size !== void 0 && (n.size = this.size), this.shadowSide !== null && (n.shadowSide = this.shadowSide), this.sizeAttenuation !== void 0 && (n.sizeAttenuation = this.sizeAttenuation), this.blending !== ar && (n.blending = this.blending), this.side !== ci && (n.side = this.side), this.vertexColors === !0 && (n.vertexColors = !0), this.opacity < 1 && (n.opacity = this.opacity), this.transparent === !0 && (n.transparent = !0), this.blendSrc !== Wa && (n.blendSrc = this.blendSrc), this.blendDst !== Xa && (n.blendDst = this.blendDst), this.blendEquation !== bi && (n.blendEquation = this.blendEquation), this.blendSrcAlpha !== null && (n.blendSrcAlpha = this.blendSrcAlpha), this.blendDstAlpha !== null && (n.blendDstAlpha = this.blendDstAlpha), this.blendEquationAlpha !== null && (n.blendEquationAlpha = this.blendEquationAlpha), this.blendColor && this.blendColor.isColor && (n.blendColor = this.blendColor.getHex()), this.blendAlpha !== 0 && (n.blendAlpha = this.blendAlpha), this.depthFunc !== cr && (n.depthFunc = this.depthFunc), this.depthTest === !1 && (n.depthTest = this.depthTest), this.depthWrite === !1 && (n.depthWrite = this.depthWrite), this.colorWrite === !1 && (n.colorWrite = this.colorWrite), this.stencilWriteMask !== 255 && (n.stencilWriteMask = this.stencilWriteMask), this.stencilFunc !== uc && (n.stencilFunc = this.stencilFunc), this.stencilRef !== 0 && (n.stencilRef = this.stencilRef), this.stencilFuncMask !== 255 && (n.stencilFuncMask = this.stencilFuncMask), this.stencilFail !== ki && (n.stencilFail = this.stencilFail), this.stencilZFail !== ki && (n.stencilZFail = this.stencilZFail), this.stencilZPass !== ki && (n.stencilZPass = this.stencilZPass), this.stencilWrite === !0 && (n.stencilWrite = this.stencilWrite), this.rotation !== void 0 && this.rotation !== 0 && (n.rotation = this.rotation), this.polygonOffset === !0 && (n.polygonOffset = !0), this.polygonOffsetFactor !== 0 && (n.polygonOffsetFactor = this.polygonOffsetFactor), this.polygonOffsetUnits !== 0 && (n.polygonOffsetUnits = this.polygonOffsetUnits), this.linewidth !== void 0 && this.linewidth !== 1 && (n.linewidth = this.linewidth), this.dashSize !== void 0 && (n.dashSize = this.dashSize), this.gapSize !== void 0 && (n.gapSize = this.gapSize), this.scale !== void 0 && (n.scale = this.scale), this.dithering === !0 && (n.dithering = !0), this.alphaTest > 0 && (n.alphaTest = this.alphaTest), this.alphaHash === !0 && (n.alphaHash = !0), this.alphaToCoverage === !0 && (n.alphaToCoverage = !0), this.premultipliedAlpha === !0 && (n.premultipliedAlpha = !0), this.forceSinglePass === !0 && (n.forceSinglePass = !0), this.wireframe === !0 && (n.wireframe = !0), this.wireframeLinewidth > 1 && (n.wireframeLinewidth = this.wireframeLinewidth), this.wireframeLinecap !== "round" && (n.wireframeLinecap = this.wireframeLinecap), this.wireframeLinejoin !== "round" && (n.wireframeLinejoin = this.wireframeLinejoin), this.flatShading === !0 && (n.flatShading = !0), this.visible === !1 && (n.visible = !1), this.toneMapped === !1 && (n.toneMapped = !1), this.fog === !1 && (n.fog = !1), Object.keys(this.userData).length > 0 && (n.userData = this.userData);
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
class Li extends Zs {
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
    super(), this.isMeshBasicMaterial = !0, this.type = "MeshBasicMaterial", this.color = new jt(16777215), this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.specularMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new Hn(), this.combine = vl, this.reflectivity = 1, this.refractionRatio = 0.98, this.wireframe = !1, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.fog = !0, this.setValues(t);
  }
  copy(t) {
    return super.copy(t), this.color.copy(t.color), this.map = t.map, this.lightMap = t.lightMap, this.lightMapIntensity = t.lightMapIntensity, this.aoMap = t.aoMap, this.aoMapIntensity = t.aoMapIntensity, this.specularMap = t.specularMap, this.alphaMap = t.alphaMap, this.envMap = t.envMap, this.envMapRotation.copy(t.envMapRotation), this.combine = t.combine, this.reflectivity = t.reflectivity, this.refractionRatio = t.refractionRatio, this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this.wireframeLinecap = t.wireframeLinecap, this.wireframeLinejoin = t.wireframeLinejoin, this.fog = t.fog, this;
  }
}
const xe = /* @__PURE__ */ new X(), vs = /* @__PURE__ */ new qt();
let Lh = 0;
class nn {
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
    this.isBufferAttribute = !0, Object.defineProperty(this, "id", { value: Lh++ }), this.name = "", this.array = t, this.itemSize = e, this.count = t !== void 0 ? t.length / e : 0, this.normalized = n, this.usage = hc, this.updateRanges = [], this.gpuType = Sn, this.version = 0;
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
        vs.fromBufferAttribute(this, e), vs.applyMatrix3(t), this.setXY(e, vs.x, vs.y);
    else if (this.itemSize === 3)
      for (let e = 0, n = this.count; e < n; e++)
        xe.fromBufferAttribute(this, e), xe.applyMatrix3(t), this.setXYZ(e, xe.x, xe.y, xe.z);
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
      xe.fromBufferAttribute(this, e), xe.applyMatrix4(t), this.setXYZ(e, xe.x, xe.y, xe.z);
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
      xe.fromBufferAttribute(this, e), xe.applyNormalMatrix(t), this.setXYZ(e, xe.x, xe.y, xe.z);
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
      xe.fromBufferAttribute(this, e), xe.transformDirection(t), this.setXYZ(e, xe.x, xe.y, xe.z);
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
    return this.normalized && (n = Ar(n, this.array)), n;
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
    return this.normalized && (e = Ar(e, this.array)), e;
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
    return this.normalized && (e = Ar(e, this.array)), e;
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
    return this.normalized && (e = Ar(e, this.array)), e;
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
    return this.normalized && (e = Ar(e, this.array)), e;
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
    return this.name !== "" && (t.name = this.name), this.usage !== hc && (t.usage = this.usage), t;
  }
}
class Dl extends nn {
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
class Il extends nn {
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
class ye extends nn {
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
let Dh = 0;
const Qe = /* @__PURE__ */ new me(), wa = /* @__PURE__ */ new We(), Zi = /* @__PURE__ */ new X(), $e = /* @__PURE__ */ new Ui(), Pr = /* @__PURE__ */ new Ui(), Ae = /* @__PURE__ */ new X();
class sn extends vr {
  /**
   * Constructs a new geometry.
   */
  constructor() {
    super(), this.isBufferGeometry = !0, Object.defineProperty(this, "id", { value: Dh++ }), this.uuid = ns(), this.name = "", this.type = "BufferGeometry", this.index = null, this.indirect = null, this.attributes = {}, this.morphAttributes = {}, this.morphTargetsRelative = !1, this.groups = [], this.boundingBox = null, this.boundingSphere = null, this.drawRange = { start: 0, count: 1 / 0 }, this.userData = {};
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
    return Array.isArray(t) ? this.index = new (Rl(t) ? Il : Dl)(t, 1) : this.index = t, this;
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
    return Qe.makeRotationFromQuaternion(t), this.applyMatrix4(Qe), this;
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
    return Qe.makeRotationX(t), this.applyMatrix4(Qe), this;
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
    return Qe.makeRotationY(t), this.applyMatrix4(Qe), this;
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
    return Qe.makeRotationZ(t), this.applyMatrix4(Qe), this;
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
    return Qe.makeTranslation(t, e, n), this.applyMatrix4(Qe), this;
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
    return Qe.makeScale(t, e, n), this.applyMatrix4(Qe), this;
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
    return wa.lookAt(t), wa.updateMatrix(), this.applyMatrix4(wa.matrix), this;
  }
  /**
   * Center the geometry based on its bounding box.
   *
   * @return {BufferGeometry} A reference to this instance.
   */
  center() {
    return this.computeBoundingBox(), this.boundingBox.getCenter(Zi).negate(), this.translate(Zi.x, Zi.y, Zi.z), this;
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
      this.setAttribute("position", new ye(n, 3));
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
    this.boundingBox === null && (this.boundingBox = new Ui());
    const t = this.attributes.position, e = this.morphAttributes.position;
    if (t && t.isGLBufferAttribute) {
      console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.", this), this.boundingBox.set(
        new X(-1 / 0, -1 / 0, -1 / 0),
        new X(1 / 0, 1 / 0, 1 / 0)
      );
      return;
    }
    if (t !== void 0) {
      if (this.boundingBox.setFromBufferAttribute(t), e)
        for (let n = 0, r = e.length; n < r; n++) {
          const s = e[n];
          $e.setFromBufferAttribute(s), this.morphTargetsRelative ? (Ae.addVectors(this.boundingBox.min, $e.min), this.boundingBox.expandByPoint(Ae), Ae.addVectors(this.boundingBox.max, $e.max), this.boundingBox.expandByPoint(Ae)) : (this.boundingBox.expandByPoint($e.min), this.boundingBox.expandByPoint($e.max));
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
    this.boundingSphere === null && (this.boundingSphere = new rs());
    const t = this.attributes.position, e = this.morphAttributes.position;
    if (t && t.isGLBufferAttribute) {
      console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.", this), this.boundingSphere.set(new X(), 1 / 0);
      return;
    }
    if (t) {
      const n = this.boundingSphere.center;
      if ($e.setFromBufferAttribute(t), e)
        for (let s = 0, a = e.length; s < a; s++) {
          const o = e[s];
          Pr.setFromBufferAttribute(o), this.morphTargetsRelative ? (Ae.addVectors($e.min, Pr.min), $e.expandByPoint(Ae), Ae.addVectors($e.max, Pr.max), $e.expandByPoint(Ae)) : ($e.expandByPoint(Pr.min), $e.expandByPoint(Pr.max));
        }
      $e.getCenter(n);
      let r = 0;
      for (let s = 0, a = t.count; s < a; s++)
        Ae.fromBufferAttribute(t, s), r = Math.max(r, n.distanceToSquared(Ae));
      if (e)
        for (let s = 0, a = e.length; s < a; s++) {
          const o = e[s], c = this.morphTargetsRelative;
          for (let l = 0, u = o.count; l < u; l++)
            Ae.fromBufferAttribute(o, l), c && (Zi.fromBufferAttribute(t, l), Ae.add(Zi)), r = Math.max(r, n.distanceToSquared(Ae));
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
    this.hasAttribute("tangent") === !1 && this.setAttribute("tangent", new nn(new Float32Array(4 * n.count), 4));
    const a = this.getAttribute("tangent"), o = [], c = [];
    for (let A = 0; A < n.count; A++)
      o[A] = new X(), c[A] = new X();
    const l = new X(), u = new X(), d = new X(), p = new qt(), f = new qt(), g = new qt(), M = new X(), _ = new X();
    function m(A, y, S) {
      l.fromBufferAttribute(n, A), u.fromBufferAttribute(n, y), d.fromBufferAttribute(n, S), p.fromBufferAttribute(s, A), f.fromBufferAttribute(s, y), g.fromBufferAttribute(s, S), u.sub(l), d.sub(l), f.sub(p), g.sub(p);
      const R = 1 / (f.x * g.y - g.x * f.y);
      isFinite(R) && (M.copy(u).multiplyScalar(g.y).addScaledVector(d, -f.y).multiplyScalar(R), _.copy(d).multiplyScalar(f.x).addScaledVector(u, -g.x).multiplyScalar(R), o[A].add(M), o[y].add(M), o[S].add(M), c[A].add(_), c[y].add(_), c[S].add(_));
    }
    let T = this.groups;
    T.length === 0 && (T = [{
      start: 0,
      count: t.count
    }]);
    for (let A = 0, y = T.length; A < y; ++A) {
      const S = T[A], R = S.start, P = S.count;
      for (let B = R, L = R + P; B < L; B += 3)
        m(
          t.getX(B + 0),
          t.getX(B + 1),
          t.getX(B + 2)
        );
    }
    const E = new X(), b = new X(), h = new X(), v = new X();
    function x(A) {
      h.fromBufferAttribute(r, A), v.copy(h);
      const y = o[A];
      E.copy(y), E.sub(h.multiplyScalar(h.dot(y))).normalize(), b.crossVectors(v, y);
      const R = b.dot(c[A]) < 0 ? -1 : 1;
      a.setXYZW(A, E.x, E.y, E.z, R);
    }
    for (let A = 0, y = T.length; A < y; ++A) {
      const S = T[A], R = S.start, P = S.count;
      for (let B = R, L = R + P; B < L; B += 3)
        x(t.getX(B + 0)), x(t.getX(B + 1)), x(t.getX(B + 2));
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
        n = new nn(new Float32Array(e.count * 3), 3), this.setAttribute("normal", n);
      else
        for (let p = 0, f = n.count; p < f; p++)
          n.setXYZ(p, 0, 0, 0);
      const r = new X(), s = new X(), a = new X(), o = new X(), c = new X(), l = new X(), u = new X(), d = new X();
      if (t)
        for (let p = 0, f = t.count; p < f; p += 3) {
          const g = t.getX(p + 0), M = t.getX(p + 1), _ = t.getX(p + 2);
          r.fromBufferAttribute(e, g), s.fromBufferAttribute(e, M), a.fromBufferAttribute(e, _), u.subVectors(a, s), d.subVectors(r, s), u.cross(d), o.fromBufferAttribute(n, g), c.fromBufferAttribute(n, M), l.fromBufferAttribute(n, _), o.add(u), c.add(u), l.add(u), n.setXYZ(g, o.x, o.y, o.z), n.setXYZ(M, c.x, c.y, c.z), n.setXYZ(_, l.x, l.y, l.z);
        }
      else
        for (let p = 0, f = e.count; p < f; p += 3)
          r.fromBufferAttribute(e, p + 0), s.fromBufferAttribute(e, p + 1), a.fromBufferAttribute(e, p + 2), u.subVectors(a, s), d.subVectors(r, s), u.cross(d), n.setXYZ(p + 0, u.x, u.y, u.z), n.setXYZ(p + 1, u.x, u.y, u.z), n.setXYZ(p + 2, u.x, u.y, u.z);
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
      const l = o.array, u = o.itemSize, d = o.normalized, p = new l.constructor(c.length * u);
      let f = 0, g = 0;
      for (let M = 0, _ = c.length; M < _; M++) {
        o.isInterleavedBufferAttribute ? f = c[M] * o.data.stride + o.offset : f = c[M] * u;
        for (let m = 0; m < u; m++)
          p[g++] = l[f++];
      }
      return new nn(p, u, d);
    }
    if (this.index === null)
      return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."), this;
    const e = new sn(), n = this.index.array, r = this.attributes;
    for (const o in r) {
      const c = r[o], l = t(c, n);
      e.setAttribute(o, l);
    }
    const s = this.morphAttributes;
    for (const o in s) {
      const c = [], l = s[o];
      for (let u = 0, d = l.length; u < d; u++) {
        const p = l[u], f = t(p, n);
        c.push(f);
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
      for (let d = 0, p = l.length; d < p; d++) {
        const f = l[d];
        u.push(f.toJSON(t.data));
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
      const u = [], d = s[l];
      for (let p = 0, f = d.length; p < f; p++)
        u.push(d[p].clone(e));
      this.morphAttributes[l] = u;
    }
    this.morphTargetsRelative = t.morphTargetsRelative;
    const a = t.groups;
    for (let l = 0, u = a.length; l < u; l++) {
      const d = a[l];
      this.addGroup(d.start, d.count, d.materialIndex);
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
const Tc = /* @__PURE__ */ new me(), gi = /* @__PURE__ */ new Eh(), xs = /* @__PURE__ */ new rs(), Ac = /* @__PURE__ */ new X(), Ms = /* @__PURE__ */ new X(), ys = /* @__PURE__ */ new X(), Ss = /* @__PURE__ */ new X(), Ra = /* @__PURE__ */ new X(), Es = /* @__PURE__ */ new X(), wc = /* @__PURE__ */ new X(), bs = /* @__PURE__ */ new X();
class Me extends We {
  /**
   * Constructs a new mesh.
   *
   * @param {BufferGeometry} [geometry] - The mesh geometry.
   * @param {Material|Array<Material>} [material] - The mesh material.
   */
  constructor(t = new sn(), e = new Li()) {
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
      Es.set(0, 0, 0);
      for (let c = 0, l = s.length; c < l; c++) {
        const u = o[c], d = s[c];
        u !== 0 && (Ra.fromBufferAttribute(d, t), a ? Es.addScaledVector(Ra, u) : Es.addScaledVector(Ra.sub(e), u));
      }
      e.add(Es);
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
    r !== void 0 && (n.boundingSphere === null && n.computeBoundingSphere(), xs.copy(n.boundingSphere), xs.applyMatrix4(s), gi.copy(t.ray).recast(t.near), !(xs.containsPoint(gi.origin) === !1 && (gi.intersectSphere(xs, Ac) === null || gi.origin.distanceToSquared(Ac) > (t.far - t.near) ** 2)) && (Tc.copy(s).invert(), gi.copy(t.ray).applyMatrix4(Tc), !(n.boundingBox !== null && gi.intersectsBox(n.boundingBox) === !1) && this._computeIntersections(t, e, gi)));
  }
  _computeIntersections(t, e, n) {
    let r;
    const s = this.geometry, a = this.material, o = s.index, c = s.attributes.position, l = s.attributes.uv, u = s.attributes.uv1, d = s.attributes.normal, p = s.groups, f = s.drawRange;
    if (o !== null)
      if (Array.isArray(a))
        for (let g = 0, M = p.length; g < M; g++) {
          const _ = p[g], m = a[_.materialIndex], T = Math.max(_.start, f.start), E = Math.min(o.count, Math.min(_.start + _.count, f.start + f.count));
          for (let b = T, h = E; b < h; b += 3) {
            const v = o.getX(b), x = o.getX(b + 1), A = o.getX(b + 2);
            r = Ts(this, m, t, n, l, u, d, v, x, A), r && (r.faceIndex = Math.floor(b / 3), r.face.materialIndex = _.materialIndex, e.push(r));
          }
        }
      else {
        const g = Math.max(0, f.start), M = Math.min(o.count, f.start + f.count);
        for (let _ = g, m = M; _ < m; _ += 3) {
          const T = o.getX(_), E = o.getX(_ + 1), b = o.getX(_ + 2);
          r = Ts(this, a, t, n, l, u, d, T, E, b), r && (r.faceIndex = Math.floor(_ / 3), e.push(r));
        }
      }
    else if (c !== void 0)
      if (Array.isArray(a))
        for (let g = 0, M = p.length; g < M; g++) {
          const _ = p[g], m = a[_.materialIndex], T = Math.max(_.start, f.start), E = Math.min(c.count, Math.min(_.start + _.count, f.start + f.count));
          for (let b = T, h = E; b < h; b += 3) {
            const v = b, x = b + 1, A = b + 2;
            r = Ts(this, m, t, n, l, u, d, v, x, A), r && (r.faceIndex = Math.floor(b / 3), r.face.materialIndex = _.materialIndex, e.push(r));
          }
        }
      else {
        const g = Math.max(0, f.start), M = Math.min(c.count, f.start + f.count);
        for (let _ = g, m = M; _ < m; _ += 3) {
          const T = _, E = _ + 1, b = _ + 2;
          r = Ts(this, a, t, n, l, u, d, T, E, b), r && (r.faceIndex = Math.floor(_ / 3), e.push(r));
        }
      }
  }
}
function Ih(i, t, e, n, r, s, a, o) {
  let c;
  if (t.side === Ve ? c = n.intersectTriangle(a, s, r, !0, o) : c = n.intersectTriangle(r, s, a, t.side === ci, o), c === null) return null;
  bs.copy(o), bs.applyMatrix4(i.matrixWorld);
  const l = e.ray.origin.distanceTo(bs);
  return l < e.near || l > e.far ? null : {
    distance: l,
    point: bs.clone(),
    object: i
  };
}
function Ts(i, t, e, n, r, s, a, o, c, l) {
  i.getVertexPosition(o, Ms), i.getVertexPosition(c, ys), i.getVertexPosition(l, Ss);
  const u = Ih(i, t, e, n, Ms, ys, Ss, wc);
  if (u) {
    const d = new X();
    mn.getBarycoord(wc, Ms, ys, Ss, d), r && (u.uv = mn.getInterpolatedAttribute(r, o, c, l, d, new qt())), s && (u.uv1 = mn.getInterpolatedAttribute(s, o, c, l, d, new qt())), a && (u.normal = mn.getInterpolatedAttribute(a, o, c, l, d, new X()), u.normal.dot(n.direction) > 0 && u.normal.multiplyScalar(-1));
    const p = {
      a: o,
      b: c,
      c: l,
      normal: new X(),
      materialIndex: 0
    };
    mn.getNormal(Ms, ys, Ss, p.normal), u.face = p, u.barycoord = d;
  }
  return u;
}
class ss extends sn {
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
    const c = [], l = [], u = [], d = [];
    let p = 0, f = 0;
    g("z", "y", "x", -1, -1, n, e, t, a, s, 0), g("z", "y", "x", 1, -1, n, e, -t, a, s, 1), g("x", "z", "y", 1, 1, t, n, e, r, a, 2), g("x", "z", "y", 1, -1, t, n, -e, r, a, 3), g("x", "y", "z", 1, -1, t, e, n, r, s, 4), g("x", "y", "z", -1, -1, t, e, -n, r, s, 5), this.setIndex(c), this.setAttribute("position", new ye(l, 3)), this.setAttribute("normal", new ye(u, 3)), this.setAttribute("uv", new ye(d, 2));
    function g(M, _, m, T, E, b, h, v, x, A, y) {
      const S = b / x, R = h / A, P = b / 2, B = h / 2, L = v / 2, N = x + 1, O = A + 1;
      let Y = 0, D = 0;
      const k = new X();
      for (let F = 0; F < O; F++) {
        const z = F * R - B;
        for (let W = 0; W < N; W++) {
          const ot = W * S - P;
          k[M] = ot * T, k[_] = z * E, k[m] = L, l.push(k.x, k.y, k.z), k[M] = 0, k[_] = 0, k[m] = v > 0 ? 1 : -1, u.push(k.x, k.y, k.z), d.push(W / x), d.push(1 - F / A), Y += 1;
        }
      }
      for (let F = 0; F < A; F++)
        for (let z = 0; z < x; z++) {
          const W = p + z + N * F, ot = p + z + N * (F + 1), Et = p + (z + 1) + N * (F + 1), At = p + (z + 1) + N * F;
          c.push(W, ot, At), c.push(ot, Et, At), D += 6;
        }
      o.addGroup(f, D, y), f += D, p += Y;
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
    return new ss(t.width, t.height, t.depth, t.widthSegments, t.heightSegments, t.depthSegments);
  }
}
function fr(i) {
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
    const n = fr(i[e]);
    for (const r in n)
      t[r] = n[r];
  }
  return t;
}
function Uh(i) {
  const t = [];
  for (let e = 0; e < i.length; e++)
    t.push(i[e].clone());
  return t;
}
function Ul(i) {
  const t = i.getRenderTarget();
  return t === null ? i.outputColorSpace : t.isXRRenderTarget === !0 ? t.texture.colorSpace : re.workingColorSpace;
}
const Nh = { clone: fr, merge: Fe };
var Fh = `void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`, Oh = `void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;
class rn extends Zs {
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
    super(), this.isShaderMaterial = !0, this.type = "ShaderMaterial", this.defines = {}, this.uniforms = {}, this.uniformsGroups = [], this.vertexShader = Fh, this.fragmentShader = Oh, this.linewidth = 1, this.wireframe = !1, this.wireframeLinewidth = 1, this.fog = !1, this.lights = !1, this.clipping = !1, this.forceSinglePass = !0, this.extensions = {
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
    return super.copy(t), this.fragmentShader = t.fragmentShader, this.vertexShader = t.vertexShader, this.uniforms = fr(t.uniforms), this.uniformsGroups = Uh(t.uniformsGroups), this.defines = Object.assign({}, t.defines), this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this.fog = t.fog, this.lights = t.lights, this.clipping = t.clipping, this.extensions = Object.assign({}, t.extensions), this.glslVersion = t.glslVersion, this;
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
class Nl extends We {
  /**
   * Constructs a new camera.
   */
  constructor() {
    super(), this.isCamera = !0, this.type = "Camera", this.matrixWorldInverse = new me(), this.projectionMatrix = new me(), this.projectionMatrixInverse = new me(), this.coordinateSystem = En, this._reversedDepth = !1;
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
const Jn = /* @__PURE__ */ new X(), Rc = /* @__PURE__ */ new qt(), Cc = /* @__PURE__ */ new qt();
class tn extends Nl {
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
    this.fov = Lo * 2 * Math.atan(e), this.updateProjectionMatrix();
  }
  /**
   * Returns the focal length from the current {@link PerspectiveCamera#fov} and
   * {@link PerspectiveCamera#filmGauge}.
   *
   * @return {number} The computed focal length.
   */
  getFocalLength() {
    const t = Math.tan(oa * 0.5 * this.fov);
    return 0.5 * this.getFilmHeight() / t;
  }
  /**
   * Returns the current vertical field of view angle in degrees considering {@link PerspectiveCamera#zoom}.
   *
   * @return {number} The effective FOV.
   */
  getEffectiveFOV() {
    return Lo * 2 * Math.atan(
      Math.tan(oa * 0.5 * this.fov) / this.zoom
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
    Jn.set(-1, -1, 0.5).applyMatrix4(this.projectionMatrixInverse), e.set(Jn.x, Jn.y).multiplyScalar(-t / Jn.z), Jn.set(1, 1, 0.5).applyMatrix4(this.projectionMatrixInverse), n.set(Jn.x, Jn.y).multiplyScalar(-t / Jn.z);
  }
  /**
   * Computes the width and height of the camera's viewable rectangle at a given distance along the viewing direction.
   *
   * @param {number} distance - The viewing distance.
   * @param {Vector2} target - The target vector that is used to store result where x is width and y is height.
   * @returns {Vector2} The view size.
   */
  getViewSize(t, e) {
    return this.getViewBounds(t, Rc, Cc), e.subVectors(Cc, Rc);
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
    let e = t * Math.tan(oa * 0.5 * this.fov) / this.zoom, n = 2 * e, r = this.aspect * n, s = -0.5 * r;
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
const Ji = -90, Qi = 1;
class Bh extends We {
  /**
   * Constructs a new cube camera.
   *
   * @param {number} near - The camera's near plane.
   * @param {number} far - The camera's far plane.
   * @param {WebGLCubeRenderTarget} renderTarget - The cube render target.
   */
  constructor(t, e, n) {
    super(), this.type = "CubeCamera", this.renderTarget = n, this.coordinateSystem = null, this.activeMipmapLevel = 0;
    const r = new tn(Ji, Qi, t, e);
    r.layers = this.layers, this.add(r);
    const s = new tn(Ji, Qi, t, e);
    s.layers = this.layers, this.add(s);
    const a = new tn(Ji, Qi, t, e);
    a.layers = this.layers, this.add(a);
    const o = new tn(Ji, Qi, t, e);
    o.layers = this.layers, this.add(o);
    const c = new tn(Ji, Qi, t, e);
    c.layers = this.layers, this.add(c);
    const l = new tn(Ji, Qi, t, e);
    l.layers = this.layers, this.add(l);
  }
  /**
   * Must be called when the coordinate system of the cube camera is changed.
   */
  updateCoordinateSystem() {
    const t = this.coordinateSystem, e = this.children.concat(), [n, r, s, a, o, c] = e;
    for (const l of e) this.remove(l);
    if (t === En)
      n.up.set(0, 1, 0), n.lookAt(1, 0, 0), r.up.set(0, 1, 0), r.lookAt(-1, 0, 0), s.up.set(0, 0, -1), s.lookAt(0, 1, 0), a.up.set(0, 0, 1), a.lookAt(0, -1, 0), o.up.set(0, 1, 0), o.lookAt(0, 0, 1), c.up.set(0, 1, 0), c.lookAt(0, 0, -1);
    else if (t === Vs)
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
    const [s, a, o, c, l, u] = this.children, d = t.getRenderTarget(), p = t.getActiveCubeFace(), f = t.getActiveMipmapLevel(), g = t.xr.enabled;
    t.xr.enabled = !1;
    const M = n.texture.generateMipmaps;
    n.texture.generateMipmaps = !1, t.setRenderTarget(n, 0, r), t.render(e, s), t.setRenderTarget(n, 1, r), t.render(e, a), t.setRenderTarget(n, 2, r), t.render(e, o), t.setRenderTarget(n, 3, r), t.render(e, c), t.setRenderTarget(n, 4, r), t.render(e, l), n.texture.generateMipmaps = M, t.setRenderTarget(n, 5, r), t.render(e, u), t.setRenderTarget(d, p, f), t.xr.enabled = g, n.texture.needsPMREMUpdate = !0;
  }
}
class Fl extends Ue {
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
  constructor(t = [], e = lr, n, r, s, a, o, c, l, u) {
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
class zh extends Pi {
  /**
   * Constructs a new cube render target.
   *
   * @param {number} [size=1] - The size of the render target.
   * @param {RenderTarget~Options} [options] - The configuration object.
   */
  constructor(t = 1, e = {}) {
    super(t, t, e), this.isWebGLCubeRenderTarget = !0;
    const n = { width: t, height: t, depth: 1 }, r = [n, n, n, n, n, n];
    this.texture = new Fl(r), this._setTextureOptions(e), this.texture.isRenderTargetTexture = !0;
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
    }, r = new ss(5, 5, 5), s = new rn({
      name: "CubemapFromEquirect",
      uniforms: fr(n.uniforms),
      vertexShader: n.vertexShader,
      fragmentShader: n.fragmentShader,
      side: Ve,
      blending: ai
    });
    s.uniforms.tEquirect.value = e;
    const a = new Me(r, s), o = e.minFilter;
    return e.minFilter === wi && (e.minFilter = yn), new Bh(1, 10, this).update(t, a), e.minFilter = o, a.geometry.dispose(), a.material.dispose(), this;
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
class Ri extends We {
  constructor() {
    super(), this.isGroup = !0, this.type = "Group";
  }
}
const kh = { type: "move" };
class Ca {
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
    return this._hand === null && (this._hand = new Ri(), this._hand.matrixAutoUpdate = !1, this._hand.visible = !1, this._hand.joints = {}, this._hand.inputState = { pinching: !1 }), this._hand;
  }
  /**
   * Returns a group representing the target ray space of the XR controller.
   *
   * @return {Group} A group representing the target ray space of the XR controller.
   */
  getTargetRaySpace() {
    return this._targetRay === null && (this._targetRay = new Ri(), this._targetRay.matrixAutoUpdate = !1, this._targetRay.visible = !1, this._targetRay.hasLinearVelocity = !1, this._targetRay.linearVelocity = new X(), this._targetRay.hasAngularVelocity = !1, this._targetRay.angularVelocity = new X()), this._targetRay;
  }
  /**
   * Returns a group representing the grip space of the XR controller.
   *
   * @return {Group} A group representing the grip space of the XR controller.
   */
  getGripSpace() {
    return this._grip === null && (this._grip = new Ri(), this._grip.matrixAutoUpdate = !1, this._grip.visible = !1, this._grip.hasLinearVelocity = !1, this._grip.linearVelocity = new X(), this._grip.hasAngularVelocity = !1, this._grip.angularVelocity = new X()), this._grip;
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
        for (const M of t.hand.values()) {
          const _ = e.getJointPose(M, n), m = this._getHandJoint(l, M);
          _ !== null && (m.matrix.fromArray(_.transform.matrix), m.matrix.decompose(m.position, m.rotation, m.scale), m.matrixWorldNeedsUpdate = !0, m.jointRadius = _.radius), m.visible = _ !== null;
        }
        const u = l.joints["index-finger-tip"], d = l.joints["thumb-tip"], p = u.position.distanceTo(d.position), f = 0.02, g = 5e-3;
        l.inputState.pinching && p > f + g ? (l.inputState.pinching = !1, this.dispatchEvent({
          type: "pinchend",
          handedness: t.handedness,
          target: this
        })) : !l.inputState.pinching && p <= f - g && (l.inputState.pinching = !0, this.dispatchEvent({
          type: "pinchstart",
          handedness: t.handedness,
          target: this
        }));
      } else
        c !== null && t.gripSpace && (s = e.getPose(t.gripSpace, n), s !== null && (c.matrix.fromArray(s.transform.matrix), c.matrix.decompose(c.position, c.rotation, c.scale), c.matrixWorldNeedsUpdate = !0, s.linearVelocity ? (c.hasLinearVelocity = !0, c.linearVelocity.copy(s.linearVelocity)) : c.hasLinearVelocity = !1, s.angularVelocity ? (c.hasAngularVelocity = !0, c.angularVelocity.copy(s.angularVelocity)) : c.hasAngularVelocity = !1));
      o !== null && (r = e.getPose(t.targetRaySpace, n), r === null && s !== null && (r = s), r !== null && (o.matrix.fromArray(r.transform.matrix), o.matrix.decompose(o.position, o.rotation, o.scale), o.matrixWorldNeedsUpdate = !0, r.linearVelocity ? (o.hasLinearVelocity = !0, o.linearVelocity.copy(r.linearVelocity)) : o.hasLinearVelocity = !1, r.angularVelocity ? (o.hasAngularVelocity = !0, o.angularVelocity.copy(r.angularVelocity)) : o.hasAngularVelocity = !1, this.dispatchEvent(kh)));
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
      const n = new Ri();
      n.matrixAutoUpdate = !1, n.visible = !1, t.joints[e.jointName] = n, t.add(n);
    }
    return t.joints[e.jointName];
  }
}
class Hh extends We {
  /**
   * Constructs a new scene.
   */
  constructor() {
    super(), this.isScene = !0, this.type = "Scene", this.background = null, this.environment = null, this.fog = null, this.backgroundBlurriness = 0, this.backgroundIntensity = 1, this.backgroundRotation = new Hn(), this.environmentIntensity = 1, this.environmentRotation = new Hn(), this.overrideMaterial = null, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
  }
  copy(t, e) {
    return super.copy(t, e), t.background !== null && (this.background = t.background.clone()), t.environment !== null && (this.environment = t.environment.clone()), t.fog !== null && (this.fog = t.fog.clone()), this.backgroundBlurriness = t.backgroundBlurriness, this.backgroundIntensity = t.backgroundIntensity, this.backgroundRotation.copy(t.backgroundRotation), this.environmentIntensity = t.environmentIntensity, this.environmentRotation.copy(t.environmentRotation), t.overrideMaterial !== null && (this.overrideMaterial = t.overrideMaterial.clone()), this.matrixAutoUpdate = t.matrixAutoUpdate, this;
  }
  toJSON(t) {
    const e = super.toJSON(t);
    return this.fog !== null && (e.object.fog = this.fog.toJSON()), this.backgroundBlurriness > 0 && (e.object.backgroundBlurriness = this.backgroundBlurriness), this.backgroundIntensity !== 1 && (e.object.backgroundIntensity = this.backgroundIntensity), e.object.backgroundRotation = this.backgroundRotation.toArray(), this.environmentIntensity !== 1 && (e.object.environmentIntensity = this.environmentIntensity), e.object.environmentRotation = this.environmentRotation.toArray(), e;
  }
}
class Gh extends Ue {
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
  constructor(t = null, e = 1, n = 1, r, s, a, o, c, l = Ke, u = Ke, d, p) {
    super(null, a, o, c, l, u, r, s, d, p), this.isDataTexture = !0, this.image = { data: t, width: e, height: n }, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1;
  }
}
class Pc extends nn {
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
const ji = /* @__PURE__ */ new me(), Lc = /* @__PURE__ */ new me(), As = [], Dc = /* @__PURE__ */ new Ui(), Vh = /* @__PURE__ */ new me(), Lr = /* @__PURE__ */ new Me(), Dr = /* @__PURE__ */ new rs();
class Wh extends Me {
  /**
   * Constructs a new instanced mesh.
   *
   * @param {BufferGeometry} [geometry] - The mesh geometry.
   * @param {Material|Array<Material>} [material] - The mesh material.
   * @param {number} count - The number of instances.
   */
  constructor(t, e, n) {
    super(t, e), this.isInstancedMesh = !0, this.instanceMatrix = new Pc(new Float32Array(n * 16), 16), this.instanceColor = null, this.morphTexture = null, this.count = n, this.boundingBox = null, this.boundingSphere = null;
    for (let r = 0; r < n; r++)
      this.setMatrixAt(r, Vh);
  }
  /**
   * Computes the bounding box of the instanced mesh, and updates {@link InstancedMesh#boundingBox}.
   * The bounding box is not automatically computed by the engine; this method must be called by your app.
   * You may need to recompute the bounding box if an instance is transformed via {@link InstancedMesh#setMatrixAt}.
   */
  computeBoundingBox() {
    const t = this.geometry, e = this.count;
    this.boundingBox === null && (this.boundingBox = new Ui()), t.boundingBox === null && t.computeBoundingBox(), this.boundingBox.makeEmpty();
    for (let n = 0; n < e; n++)
      this.getMatrixAt(n, ji), Dc.copy(t.boundingBox).applyMatrix4(ji), this.boundingBox.union(Dc);
  }
  /**
   * Computes the bounding sphere of the instanced mesh, and updates {@link InstancedMesh#boundingSphere}
   * The engine automatically computes the bounding sphere when it is needed, e.g., for ray casting or view frustum culling.
   * You may need to recompute the bounding sphere if an instance is transformed via {@link InstancedMesh#setMatrixAt}.
   */
  computeBoundingSphere() {
    const t = this.geometry, e = this.count;
    this.boundingSphere === null && (this.boundingSphere = new rs()), t.boundingSphere === null && t.computeBoundingSphere(), this.boundingSphere.makeEmpty();
    for (let n = 0; n < e; n++)
      this.getMatrixAt(n, ji), Dr.copy(t.boundingSphere).applyMatrix4(ji), this.boundingSphere.union(Dr);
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
    if (Lr.geometry = this.geometry, Lr.material = this.material, Lr.material !== void 0 && (this.boundingSphere === null && this.computeBoundingSphere(), Dr.copy(this.boundingSphere), Dr.applyMatrix4(n), t.ray.intersectsSphere(Dr) !== !1))
      for (let s = 0; s < r; s++) {
        this.getMatrixAt(s, ji), Lc.multiplyMatrices(n, ji), Lr.matrixWorld = Lc, Lr.raycast(t, As);
        for (let a = 0, o = As.length; a < o; a++) {
          const c = As[a];
          c.instanceId = s, c.object = this, e.push(c);
        }
        As.length = 0;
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
    this.instanceColor === null && (this.instanceColor = new Pc(new Float32Array(this.instanceMatrix.count * 3).fill(1), 3)), e.toArray(this.instanceColor.array, t * 3);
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
    this.morphTexture === null && (this.morphTexture = new Gh(new Float32Array(r * this.count), r, this.count, Vo, Sn));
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
const Pa = /* @__PURE__ */ new X(), Xh = /* @__PURE__ */ new X(), qh = /* @__PURE__ */ new Kt();
class yi {
  /**
   * Constructs a new plane.
   *
   * @param {Vector3} [normal=(1,0,0)] - A unit length vector defining the normal of the plane.
   * @param {number} [constant=0] - The signed distance from the origin to the plane.
   */
  constructor(t = new X(1, 0, 0), e = 0) {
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
    const r = Pa.subVectors(n, e).cross(Xh.subVectors(t, e)).normalize();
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
    const n = t.delta(Pa), r = this.normal.dot(n);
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
    const n = e || qh.getNormalMatrix(t), r = this.coplanarPoint(Pa).applyMatrix4(t), s = this.normal.applyMatrix3(n).normalize();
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
const _i = /* @__PURE__ */ new rs(), Yh = /* @__PURE__ */ new qt(0.5, 0.5), ws = /* @__PURE__ */ new X();
class Ol {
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
  constructor(t = new yi(), e = new yi(), n = new yi(), r = new yi(), s = new yi(), a = new yi()) {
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
  setFromProjectionMatrix(t, e = En, n = !1) {
    const r = this.planes, s = t.elements, a = s[0], o = s[1], c = s[2], l = s[3], u = s[4], d = s[5], p = s[6], f = s[7], g = s[8], M = s[9], _ = s[10], m = s[11], T = s[12], E = s[13], b = s[14], h = s[15];
    if (r[0].setComponents(l - a, f - u, m - g, h - T).normalize(), r[1].setComponents(l + a, f + u, m + g, h + T).normalize(), r[2].setComponents(l + o, f + d, m + M, h + E).normalize(), r[3].setComponents(l - o, f - d, m - M, h - E).normalize(), n)
      r[4].setComponents(c, p, _, b).normalize(), r[5].setComponents(l - c, f - p, m - _, h - b).normalize();
    else if (r[4].setComponents(l - c, f - p, m - _, h - b).normalize(), e === En)
      r[5].setComponents(l + c, f + p, m + _, h + b).normalize();
    else if (e === Vs)
      r[5].setComponents(c, p, _, b).normalize();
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
      t.boundingSphere === null && t.computeBoundingSphere(), _i.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);
    else {
      const e = t.geometry;
      e.boundingSphere === null && e.computeBoundingSphere(), _i.copy(e.boundingSphere).applyMatrix4(t.matrixWorld);
    }
    return this.intersectsSphere(_i);
  }
  /**
   * Returns `true` if the given sprite is intersecting this frustum.
   *
   * @param {Sprite} sprite - The sprite to test.
   * @return {boolean} Whether the sprite is intersecting this frustum or not.
   */
  intersectsSprite(t) {
    _i.center.set(0, 0, 0);
    const e = Yh.distanceTo(t.center);
    return _i.radius = 0.7071067811865476 + e, _i.applyMatrix4(t.matrixWorld), this.intersectsSphere(_i);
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
      if (ws.x = r.normal.x > 0 ? t.max.x : t.min.x, ws.y = r.normal.y > 0 ? t.max.y : t.min.y, ws.z = r.normal.z > 0 ? t.max.z : t.min.z, r.distanceToPoint(ws) < 0)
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
class Bl extends Ue {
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
class zl extends Ue {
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
  constructor(t, e, n = Ci, r, s, a, o = Ke, c = Ke, l, u = Xr, d = 1) {
    if (u !== Xr && u !== qr)
      throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");
    const p = { width: t, height: e, depth: d };
    super(p, r, s, a, o, c, u, n, l), this.isDepthTexture = !0, this.flipY = !1, this.generateMipmaps = !1, this.compareFunction = null;
  }
  copy(t) {
    return super.copy(t), this.source = new Yo(Object.assign({}, t.image)), this.compareFunction = t.compareFunction, this;
  }
  toJSON(t) {
    const e = super.toJSON(t);
    return this.compareFunction !== null && (e.compareFunction = this.compareFunction), e;
  }
}
class kl extends Ue {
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
class $r extends sn {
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
    const a = [], o = [], c = [], l = [], u = e / 2, d = Math.PI / 2 * t, p = e, f = 2 * d + p, g = n * 2 + s, M = r + 1, _ = new X(), m = new X();
    for (let T = 0; T <= g; T++) {
      let E = 0, b = 0, h = 0, v = 0;
      if (T <= n) {
        const y = T / n, S = y * Math.PI / 2;
        b = -u - t * Math.cos(S), h = t * Math.sin(S), v = -t * Math.cos(S), E = y * d;
      } else if (T <= n + s) {
        const y = (T - n) / s;
        b = -u + y * e, h = t, v = 0, E = d + y * p;
      } else {
        const y = (T - n - s) / n, S = y * Math.PI / 2;
        b = u + t * Math.sin(S), h = t * Math.cos(S), v = t * Math.sin(S), E = d + p + y * d;
      }
      const x = Math.max(0, Math.min(1, E / f));
      let A = 0;
      T === 0 ? A = 0.5 / r : T === g && (A = -0.5 / r);
      for (let y = 0; y <= r; y++) {
        const S = y / r, R = S * Math.PI * 2, P = Math.sin(R), B = Math.cos(R);
        m.x = -h * B, m.y = b, m.z = h * P, o.push(m.x, m.y, m.z), _.set(
          -h * B,
          v,
          h * P
        ), _.normalize(), c.push(_.x, _.y, _.z), l.push(S + A, x);
      }
      if (T > 0) {
        const y = (T - 1) * M;
        for (let S = 0; S < r; S++) {
          const R = y + S, P = y + S + 1, B = T * M + S, L = T * M + S + 1;
          a.push(R, P, B), a.push(P, L, B);
        }
      }
    }
    this.setIndex(a), this.setAttribute("position", new ye(o, 3)), this.setAttribute("normal", new ye(c, 3)), this.setAttribute("uv", new ye(l, 2));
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
    return new $r(t.radius, t.height, t.capSegments, t.radialSegments, t.heightSegments);
  }
}
class Vn {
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
    const u = n[r], p = n[r + 1] - u, f = (a - u) / p;
    return (r + f) / (s - 1);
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
    const a = this.getPoint(r), o = this.getPoint(s), c = e || (a.isVector2 ? new qt() : new X());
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
    const n = new X(), r = [], s = [], a = [], o = new X(), c = new me();
    for (let f = 0; f <= t; f++) {
      const g = f / t;
      r[f] = this.getTangentAt(g, new X());
    }
    s[0] = new X(), a[0] = new X();
    let l = Number.MAX_VALUE;
    const u = Math.abs(r[0].x), d = Math.abs(r[0].y), p = Math.abs(r[0].z);
    u <= l && (l = u, n.set(1, 0, 0)), d <= l && (l = d, n.set(0, 1, 0)), p <= l && n.set(0, 0, 1), o.crossVectors(r[0], n).normalize(), s[0].crossVectors(r[0], o), a[0].crossVectors(r[0], s[0]);
    for (let f = 1; f <= t; f++) {
      if (s[f] = s[f - 1].clone(), a[f] = a[f - 1].clone(), o.crossVectors(r[f - 1], r[f]), o.length() > Number.EPSILON) {
        o.normalize();
        const g = Math.acos(Qt(r[f - 1].dot(r[f]), -1, 1));
        s[f].applyMatrix4(c.makeRotationAxis(o, g));
      }
      a[f].crossVectors(r[f], s[f]);
    }
    if (e === !0) {
      let f = Math.acos(Qt(s[0].dot(s[t]), -1, 1));
      f /= t, r[0].dot(o.crossVectors(s[0], s[t])) > 0 && (f = -f);
      for (let g = 1; g <= t; g++)
        s[g].applyMatrix4(c.makeRotationAxis(r[g], f * g)), a[g].crossVectors(r[g], s[g]);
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
class Hl extends Vn {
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
      const u = Math.cos(this.aRotation), d = Math.sin(this.aRotation), p = c - this.aX, f = l - this.aY;
      c = p * u - f * d + this.aX, l = p * d + f * u + this.aY;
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
class $h extends Hl {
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
function $o() {
  let i = 0, t = 0, e = 0, n = 0;
  function r(s, a, o, c) {
    i = s, t = o, e = -3 * s + 3 * a - 2 * o - c, n = 2 * s - 2 * a + o + c;
  }
  return {
    initCatmullRom: function(s, a, o, c, l) {
      r(a, o, l * (o - s), l * (c - a));
    },
    initNonuniformCatmullRom: function(s, a, o, c, l, u, d) {
      let p = (a - s) / l - (o - s) / (l + u) + (o - a) / u, f = (o - a) / u - (c - a) / (u + d) + (c - o) / d;
      p *= u, f *= u, r(a, o, p, f);
    },
    calc: function(s) {
      const a = s * s, o = a * s;
      return i + t * s + e * a + n * o;
    }
  };
}
const Rs = /* @__PURE__ */ new X(), La = /* @__PURE__ */ new $o(), Da = /* @__PURE__ */ new $o(), Ia = /* @__PURE__ */ new $o();
class Ko extends Vn {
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
  getPoint(t, e = new X()) {
    const n = e, r = this.points, s = r.length, a = (s - (this.closed ? 0 : 1)) * t;
    let o = Math.floor(a), c = a - o;
    this.closed ? o += o > 0 ? 0 : (Math.floor(Math.abs(o) / s) + 1) * s : c === 0 && o === s - 1 && (o = s - 2, c = 1);
    let l, u;
    this.closed || o > 0 ? l = r[(o - 1) % s] : (Rs.subVectors(r[0], r[1]).add(r[0]), l = Rs);
    const d = r[o % s], p = r[(o + 1) % s];
    if (this.closed || o + 2 < s ? u = r[(o + 2) % s] : (Rs.subVectors(r[s - 1], r[s - 2]).add(r[s - 1]), u = Rs), this.curveType === "centripetal" || this.curveType === "chordal") {
      const f = this.curveType === "chordal" ? 0.5 : 0.25;
      let g = Math.pow(l.distanceToSquared(d), f), M = Math.pow(d.distanceToSquared(p), f), _ = Math.pow(p.distanceToSquared(u), f);
      M < 1e-4 && (M = 1), g < 1e-4 && (g = M), _ < 1e-4 && (_ = M), La.initNonuniformCatmullRom(l.x, d.x, p.x, u.x, g, M, _), Da.initNonuniformCatmullRom(l.y, d.y, p.y, u.y, g, M, _), Ia.initNonuniformCatmullRom(l.z, d.z, p.z, u.z, g, M, _);
    } else this.curveType === "catmullrom" && (La.initCatmullRom(l.x, d.x, p.x, u.x, this.tension), Da.initCatmullRom(l.y, d.y, p.y, u.y, this.tension), Ia.initCatmullRom(l.z, d.z, p.z, u.z, this.tension));
    return n.set(
      La.calc(c),
      Da.calc(c),
      Ia.calc(c)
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
      this.points.push(new X().fromArray(r));
    }
    return this.closed = t.closed, this.curveType = t.curveType, this.tension = t.tension, this;
  }
}
function Ic(i, t, e, n, r) {
  const s = (n - t) * 0.5, a = (r - e) * 0.5, o = i * i, c = i * o;
  return (2 * e - 2 * n + s + a) * c + (-3 * e + 3 * n - 2 * s - a) * o + s * i + e;
}
function Kh(i, t) {
  const e = 1 - i;
  return e * e * t;
}
function Zh(i, t) {
  return 2 * (1 - i) * i * t;
}
function Jh(i, t) {
  return i * i * t;
}
function Br(i, t, e, n) {
  return Kh(i, t) + Zh(i, e) + Jh(i, n);
}
function Qh(i, t) {
  const e = 1 - i;
  return e * e * e * t;
}
function jh(i, t) {
  const e = 1 - i;
  return 3 * e * e * i * t;
}
function tf(i, t) {
  return 3 * (1 - i) * i * i * t;
}
function ef(i, t) {
  return i * i * i * t;
}
function zr(i, t, e, n, r) {
  return Qh(i, t) + jh(i, e) + tf(i, n) + ef(i, r);
}
class nf extends Vn {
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
      zr(t, r.x, s.x, a.x, o.x),
      zr(t, r.y, s.y, a.y, o.y)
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
class rf extends Vn {
  /**
   * Constructs a new Cubic Bezier curve.
   *
   * @param {Vector3} [v0] - The start point.
   * @param {Vector3} [v1] - The first control point.
   * @param {Vector3} [v2] - The second control point.
   * @param {Vector3} [v3] - The end point.
   */
  constructor(t = new X(), e = new X(), n = new X(), r = new X()) {
    super(), this.isCubicBezierCurve3 = !0, this.type = "CubicBezierCurve3", this.v0 = t, this.v1 = e, this.v2 = n, this.v3 = r;
  }
  /**
   * Returns a point on the curve.
   *
   * @param {number} t - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
   * @param {Vector3} [optionalTarget] - The optional target vector the result is written to.
   * @return {Vector3} The position on the curve.
   */
  getPoint(t, e = new X()) {
    const n = e, r = this.v0, s = this.v1, a = this.v2, o = this.v3;
    return n.set(
      zr(t, r.x, s.x, a.x, o.x),
      zr(t, r.y, s.y, a.y, o.y),
      zr(t, r.z, s.z, a.z, o.z)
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
class sf extends Vn {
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
class af extends Vn {
  /**
   * Constructs a new line curve.
   *
   * @param {Vector3} [v1] - The start point.
   * @param {Vector3} [v2] - The end point.
   */
  constructor(t = new X(), e = new X()) {
    super(), this.isLineCurve3 = !0, this.type = "LineCurve3", this.v1 = t, this.v2 = e;
  }
  /**
   * Returns a point on the line.
   *
   * @param {number} t - A interpolation factor representing a position on the line. Must be in the range `[0,1]`.
   * @param {Vector3} [optionalTarget] - The optional target vector the result is written to.
   * @return {Vector3} The position on the line.
   */
  getPoint(t, e = new X()) {
    const n = e;
    return t === 1 ? n.copy(this.v2) : (n.copy(this.v2).sub(this.v1), n.multiplyScalar(t).add(this.v1)), n;
  }
  // Line curve is linear, so we can overwrite default getPointAt
  getPointAt(t, e) {
    return this.getPoint(t, e);
  }
  getTangent(t, e = new X()) {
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
class of extends Vn {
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
      Br(t, r.x, s.x, a.x),
      Br(t, r.y, s.y, a.y)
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
class Gl extends Vn {
  /**
   * Constructs a new Quadratic Bezier curve.
   *
   * @param {Vector3} [v0] - The start point.
   * @param {Vector3} [v1] - The control point.
   * @param {Vector3} [v2] - The end point.
   */
  constructor(t = new X(), e = new X(), n = new X()) {
    super(), this.isQuadraticBezierCurve3 = !0, this.type = "QuadraticBezierCurve3", this.v0 = t, this.v1 = e, this.v2 = n;
  }
  /**
   * Returns a point on the curve.
   *
   * @param {number} t - A interpolation factor representing a position on the curve. Must be in the range `[0,1]`.
   * @param {Vector3} [optionalTarget] - The optional target vector the result is written to.
   * @return {Vector3} The position on the curve.
   */
  getPoint(t, e = new X()) {
    const n = e, r = this.v0, s = this.v1, a = this.v2;
    return n.set(
      Br(t, r.x, s.x, a.x),
      Br(t, r.y, s.y, a.y),
      Br(t, r.z, s.z, a.z)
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
class cf extends Vn {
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
    const n = e, r = this.points, s = (r.length - 1) * t, a = Math.floor(s), o = s - a, c = r[a === 0 ? a : a - 1], l = r[a], u = r[a > r.length - 2 ? r.length - 1 : a + 1], d = r[a > r.length - 3 ? r.length - 1 : a + 2];
    return n.set(
      Ic(o, c.x, l.x, u.x, d.x),
      Ic(o, c.y, l.y, u.y, d.y)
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
var lf = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  ArcCurve: $h,
  CatmullRomCurve3: Ko,
  CubicBezierCurve: nf,
  CubicBezierCurve3: rf,
  EllipseCurve: Hl,
  LineCurve: sf,
  LineCurve3: af,
  QuadraticBezierCurve: of,
  QuadraticBezierCurve3: Gl,
  SplineCurve: cf
});
class Ni extends sn {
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
    const s = t / 2, a = e / 2, o = Math.floor(n), c = Math.floor(r), l = o + 1, u = c + 1, d = t / o, p = e / c, f = [], g = [], M = [], _ = [];
    for (let m = 0; m < u; m++) {
      const T = m * p - a;
      for (let E = 0; E < l; E++) {
        const b = E * d - s;
        g.push(b, -T, 0), M.push(0, 0, 1), _.push(E / o), _.push(1 - m / c);
      }
    }
    for (let m = 0; m < c; m++)
      for (let T = 0; T < o; T++) {
        const E = T + l * m, b = T + l * (m + 1), h = T + 1 + l * (m + 1), v = T + 1 + l * m;
        f.push(E, b, v), f.push(b, h, v);
      }
    this.setIndex(f), this.setAttribute("position", new ye(g, 3)), this.setAttribute("normal", new ye(M, 3)), this.setAttribute("uv", new ye(_, 2));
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
    return new Ni(t.width, t.height, t.widthSegments, t.heightSegments);
  }
}
class li extends sn {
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
    const u = [], d = new X(), p = new X(), f = [], g = [], M = [], _ = [];
    for (let m = 0; m <= n; m++) {
      const T = [], E = m / n;
      let b = 0;
      m === 0 && a === 0 ? b = 0.5 / e : m === n && c === Math.PI && (b = -0.5 / e);
      for (let h = 0; h <= e; h++) {
        const v = h / e;
        d.x = -t * Math.cos(r + v * s) * Math.sin(a + E * o), d.y = t * Math.cos(a + E * o), d.z = t * Math.sin(r + v * s) * Math.sin(a + E * o), g.push(d.x, d.y, d.z), p.copy(d).normalize(), M.push(p.x, p.y, p.z), _.push(v + b, 1 - E), T.push(l++);
      }
      u.push(T);
    }
    for (let m = 0; m < n; m++)
      for (let T = 0; T < e; T++) {
        const E = u[m][T + 1], b = u[m][T], h = u[m + 1][T], v = u[m + 1][T + 1];
        (m !== 0 || a > 0) && f.push(E, b, v), (m !== n - 1 || c < Math.PI) && f.push(b, h, v);
      }
    this.setIndex(f), this.setAttribute("position", new ye(g, 3)), this.setAttribute("normal", new ye(M, 3)), this.setAttribute("uv", new ye(_, 2));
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
class Js extends sn {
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
    const a = [], o = [], c = [], l = [], u = new X(), d = new X(), p = new X();
    for (let f = 0; f <= n; f++)
      for (let g = 0; g <= r; g++) {
        const M = g / r * s, _ = f / n * Math.PI * 2;
        d.x = (t + e * Math.cos(_)) * Math.cos(M), d.y = (t + e * Math.cos(_)) * Math.sin(M), d.z = e * Math.sin(_), o.push(d.x, d.y, d.z), u.x = t * Math.cos(M), u.y = t * Math.sin(M), p.subVectors(d, u).normalize(), c.push(p.x, p.y, p.z), l.push(g / r), l.push(f / n);
      }
    for (let f = 1; f <= n; f++)
      for (let g = 1; g <= r; g++) {
        const M = (r + 1) * f + g - 1, _ = (r + 1) * (f - 1) + g - 1, m = (r + 1) * (f - 1) + g, T = (r + 1) * f + g;
        a.push(M, _, T), a.push(_, m, T);
      }
    this.setIndex(a), this.setAttribute("position", new ye(o, 3)), this.setAttribute("normal", new ye(c, 3)), this.setAttribute("uv", new ye(l, 2));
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
    return new Js(t.radius, t.tube, t.radialSegments, t.tubularSegments, t.arc);
  }
}
class Qs extends sn {
  /**
   * Constructs a new tube geometry.
   *
   * @param {Curve} [path=QuadraticBezierCurve3] - A 3D curve defining the path of the tube.
   * @param {number} [tubularSegments=64] - The number of segments that make up the tube.
   * @param {number} [radius=1] -The radius of the tube.
   * @param {number} [radialSegments=8] - The number of segments that make up the cross-section.
   * @param {boolean} [closed=false] - Whether the tube is closed or not.
   */
  constructor(t = new Gl(new X(-1, -1, 0), new X(-1, 1, 0), new X(1, 1, 0)), e = 64, n = 1, r = 8, s = !1) {
    super(), this.type = "TubeGeometry", this.parameters = {
      path: t,
      tubularSegments: e,
      radius: n,
      radialSegments: r,
      closed: s
    };
    const a = t.computeFrenetFrames(e, s);
    this.tangents = a.tangents, this.normals = a.normals, this.binormals = a.binormals;
    const o = new X(), c = new X(), l = new qt();
    let u = new X();
    const d = [], p = [], f = [], g = [];
    M(), this.setIndex(g), this.setAttribute("position", new ye(d, 3)), this.setAttribute("normal", new ye(p, 3)), this.setAttribute("uv", new ye(f, 2));
    function M() {
      for (let E = 0; E < e; E++)
        _(E);
      _(s === !1 ? e : 0), T(), m();
    }
    function _(E) {
      u = t.getPointAt(E / e, u);
      const b = a.normals[E], h = a.binormals[E];
      for (let v = 0; v <= r; v++) {
        const x = v / r * Math.PI * 2, A = Math.sin(x), y = -Math.cos(x);
        c.x = y * b.x + A * h.x, c.y = y * b.y + A * h.y, c.z = y * b.z + A * h.z, c.normalize(), p.push(c.x, c.y, c.z), o.x = u.x + n * c.x, o.y = u.y + n * c.y, o.z = u.z + n * c.z, d.push(o.x, o.y, o.z);
      }
    }
    function m() {
      for (let E = 1; E <= e; E++)
        for (let b = 1; b <= r; b++) {
          const h = (r + 1) * (E - 1) + (b - 1), v = (r + 1) * E + (b - 1), x = (r + 1) * E + b, A = (r + 1) * (E - 1) + b;
          g.push(h, v, A), g.push(v, x, A);
        }
    }
    function T() {
      for (let E = 0; E <= e; E++)
        for (let b = 0; b <= r; b++)
          l.x = E / e, l.y = b / r, f.push(l.x, l.y);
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
    return new Qs(
      new lf[t.path.type]().fromJSON(t.path),
      t.tubularSegments,
      t.radius,
      t.radialSegments,
      t.closed
    );
  }
}
class uf extends Zs {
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
    super(), this.isMeshDepthMaterial = !0, this.type = "MeshDepthMaterial", this.depthPacking = nh, this.map = null, this.alphaMap = null, this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.wireframe = !1, this.wireframeLinewidth = 1, this.setValues(t);
  }
  copy(t) {
    return super.copy(t), this.depthPacking = t.depthPacking, this.map = t.map, this.alphaMap = t.alphaMap, this.displacementMap = t.displacementMap, this.displacementScale = t.displacementScale, this.displacementBias = t.displacementBias, this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this;
  }
}
class hf extends Zs {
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
class ff extends Nl {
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
class df extends tn {
  /**
   * Constructs a new array camera.
   *
   * @param {Array<PerspectiveCamera>} [array=[]] - An array of perspective sub cameras.
   */
  constructor(t = []) {
    super(), this.isArrayCamera = !0, this.isMultiViewCamera = !1, this.cameras = t;
  }
}
function Uc(i, t, e, n) {
  const r = pf(n);
  switch (e) {
    case bl:
      return i * t;
    case Vo:
      return i * t / r.components * r.byteLength;
    case Wo:
      return i * t / r.components * r.byteLength;
    case Al:
      return i * t * 2 / r.components * r.byteLength;
    case Xo:
      return i * t * 2 / r.components * r.byteLength;
    case Tl:
      return i * t * 3 / r.components * r.byteLength;
    case gn:
      return i * t * 4 / r.components * r.byteLength;
    case qo:
      return i * t * 4 / r.components * r.byteLength;
    case Is:
    case Us:
      return Math.floor((i + 3) / 4) * Math.floor((t + 3) / 4) * 8;
    case Ns:
    case Fs:
      return Math.floor((i + 3) / 4) * Math.floor((t + 3) / 4) * 16;
    case io:
    case so:
      return Math.max(i, 16) * Math.max(t, 8) / 4;
    case no:
    case ro:
      return Math.max(i, 8) * Math.max(t, 8) / 2;
    case ao:
    case oo:
      return Math.floor((i + 3) / 4) * Math.floor((t + 3) / 4) * 8;
    case co:
      return Math.floor((i + 3) / 4) * Math.floor((t + 3) / 4) * 16;
    case lo:
      return Math.floor((i + 3) / 4) * Math.floor((t + 3) / 4) * 16;
    case uo:
      return Math.floor((i + 4) / 5) * Math.floor((t + 3) / 4) * 16;
    case ho:
      return Math.floor((i + 4) / 5) * Math.floor((t + 4) / 5) * 16;
    case fo:
      return Math.floor((i + 5) / 6) * Math.floor((t + 4) / 5) * 16;
    case po:
      return Math.floor((i + 5) / 6) * Math.floor((t + 5) / 6) * 16;
    case mo:
      return Math.floor((i + 7) / 8) * Math.floor((t + 4) / 5) * 16;
    case go:
      return Math.floor((i + 7) / 8) * Math.floor((t + 5) / 6) * 16;
    case _o:
      return Math.floor((i + 7) / 8) * Math.floor((t + 7) / 8) * 16;
    case vo:
      return Math.floor((i + 9) / 10) * Math.floor((t + 4) / 5) * 16;
    case xo:
      return Math.floor((i + 9) / 10) * Math.floor((t + 5) / 6) * 16;
    case Mo:
      return Math.floor((i + 9) / 10) * Math.floor((t + 7) / 8) * 16;
    case yo:
      return Math.floor((i + 9) / 10) * Math.floor((t + 9) / 10) * 16;
    case So:
      return Math.floor((i + 11) / 12) * Math.floor((t + 9) / 10) * 16;
    case Eo:
      return Math.floor((i + 11) / 12) * Math.floor((t + 11) / 12) * 16;
    case bo:
    case To:
    case Ao:
      return Math.ceil(i / 4) * Math.ceil(t / 4) * 16;
    case wo:
    case Ro:
      return Math.ceil(i / 4) * Math.ceil(t / 4) * 8;
    case Co:
    case Po:
      return Math.ceil(i / 4) * Math.ceil(t / 4) * 16;
  }
  throw new Error(
    `Unable to determine texture byte length for ${e} format.`
  );
}
function pf(i) {
  switch (i) {
    case kn:
    case Ml:
      return { byteLength: 1, components: 1 };
    case Vr:
    case yl:
    case es:
      return { byteLength: 2, components: 1 };
    case Ho:
    case Go:
      return { byteLength: 2, components: 4 };
    case Ci:
    case ko:
    case Sn:
      return { byteLength: 4, components: 1 };
    case Sl:
    case El:
      return { byteLength: 4, components: 3 };
  }
  throw new Error(`Unknown texture type ${i}.`);
}
typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register", { detail: {
  revision: zo
} }));
typeof window < "u" && (window.__THREE__ ? console.warn("WARNING: Multiple instances of Three.js being imported.") : window.__THREE__ = zo);
/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */
function Vl() {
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
function mf(i) {
  const t = /* @__PURE__ */ new WeakMap();
  function e(o, c) {
    const l = o.array, u = o.usage, d = l.byteLength, p = i.createBuffer();
    i.bindBuffer(c, p), i.bufferData(c, l, u), o.onUploadCallback();
    let f;
    if (l instanceof Float32Array)
      f = i.FLOAT;
    else if (typeof Float16Array < "u" && l instanceof Float16Array)
      f = i.HALF_FLOAT;
    else if (l instanceof Uint16Array)
      o.isFloat16BufferAttribute ? f = i.HALF_FLOAT : f = i.UNSIGNED_SHORT;
    else if (l instanceof Int16Array)
      f = i.SHORT;
    else if (l instanceof Uint32Array)
      f = i.UNSIGNED_INT;
    else if (l instanceof Int32Array)
      f = i.INT;
    else if (l instanceof Int8Array)
      f = i.BYTE;
    else if (l instanceof Uint8Array)
      f = i.UNSIGNED_BYTE;
    else if (l instanceof Uint8ClampedArray)
      f = i.UNSIGNED_BYTE;
    else
      throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: " + l);
    return {
      buffer: p,
      type: f,
      bytesPerElement: l.BYTES_PER_ELEMENT,
      version: o.version,
      size: d
    };
  }
  function n(o, c, l) {
    const u = c.array, d = c.updateRanges;
    if (i.bindBuffer(l, o), d.length === 0)
      i.bufferSubData(l, 0, u);
    else {
      d.sort((f, g) => f.start - g.start);
      let p = 0;
      for (let f = 1; f < d.length; f++) {
        const g = d[p], M = d[f];
        M.start <= g.start + g.count + 1 ? g.count = Math.max(
          g.count,
          M.start + M.count - g.start
        ) : (++p, d[p] = M);
      }
      d.length = p + 1;
      for (let f = 0, g = d.length; f < g; f++) {
        const M = d[f];
        i.bufferSubData(
          l,
          M.start * u.BYTES_PER_ELEMENT,
          u,
          M.start,
          M.count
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
var gf = `#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`, _f = `#ifdef USE_ALPHAHASH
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
#endif`, vf = `#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`, xf = `#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`, Mf = `#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`, yf = `#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`, Sf = `#ifdef USE_AOMAP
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
#endif`, Ef = `#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`, bf = `#ifdef USE_BATCHING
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
#endif`, Tf = `#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`, Af = `vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`, wf = `vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`, Rf = `float G_BlinnPhong_Implicit( ) {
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
} // validated`, Cf = `#ifdef USE_IRIDESCENCE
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
#endif`, Pf = `#ifdef USE_BUMPMAP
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
#endif`, Lf = `#if NUM_CLIPPING_PLANES > 0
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
#endif`, Df = `#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`, If = `#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`, Uf = `#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`, Nf = `#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`, Ff = `#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`, Of = `#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`, Bf = `#if defined( USE_COLOR_ALPHA )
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
#endif`, zf = `#define PI 3.141592653589793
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
} // validated`, kf = `#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`, Hf = `vec3 transformedNormal = objectNormal;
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
#endif`, Gf = `#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`, Vf = `#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`, Wf = `#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`, Xf = `#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`, qf = "gl_FragColor = linearToOutputTexel( gl_FragColor );", Yf = `vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`, $f = `#ifdef USE_ENVMAP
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
#endif`, Kf = `#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`, Zf = `#ifdef USE_ENVMAP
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
#endif`, Jf = `#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`, Qf = `#ifdef USE_ENVMAP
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
#endif`, jf = `#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`, td = `#ifdef USE_FOG
	varying float vFogDepth;
#endif`, ed = `#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`, nd = `#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`, id = `#ifdef USE_GRADIENTMAP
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
}`, rd = `#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`, sd = `LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`, ad = `varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`, od = `uniform bool receiveShadow;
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
#endif`, cd = `#ifdef USE_ENVMAP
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
#endif`, ld = `ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`, ud = `varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`, hd = `BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`, fd = `varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`, dd = `PhysicalMaterial material;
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
#endif`, pd = `struct PhysicalMaterial {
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
}`, md = `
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
#endif`, gd = `#if defined( RE_IndirectDiffuse )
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
#endif`, _d = `#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`, vd = `#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`, xd = `#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`, Md = `#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`, yd = `#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`, Sd = `#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`, Ed = `#ifdef USE_MAP
	uniform sampler2D map;
#endif`, bd = `#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`, Td = `#if defined( USE_POINTS_UV )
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
#endif`, Ad = `float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`, wd = `#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`, Rd = `#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`, Cd = `#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`, Pd = `#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`, Ld = `#ifdef USE_MORPHTARGETS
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
#endif`, Dd = `#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`, Id = `float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`, Ud = `#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`, Nd = `#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`, Fd = `#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`, Od = `#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`, Bd = `#ifdef USE_NORMALMAP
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
#endif`, zd = `#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`, kd = `#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`, Hd = `#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`, Gd = `#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`, Vd = `#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`, Wd = `vec3 packNormalToRGB( const in vec3 normal ) {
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
}`, Xd = `#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`, qd = `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`, Yd = `#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`, $d = `#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`, Kd = `float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`, Zd = `#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`, Jd = `#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`, Qd = `#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`, jd = `#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`, tp = `float getShadowMask() {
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
}`, ep = `#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`, np = `#ifdef USE_SKINNING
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
#endif`, ip = `#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`, rp = `#ifdef USE_SKINNING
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
#endif`, sp = `float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`, ap = `#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`, op = `#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`, cp = `#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`, lp = `#ifdef USE_TRANSMISSION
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
#endif`, up = `#ifdef USE_TRANSMISSION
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
#endif`, hp = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`, fp = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`, dp = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`, pp = `#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;
const mp = `varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`, gp = `uniform sampler2D t2D;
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
}`, _p = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`, vp = `#ifdef ENVMAP_TYPE_CUBE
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
}`, xp = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`, Mp = `uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, yp = `#include <common>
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
}`, Sp = `#if DEPTH_PACKING == 3200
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
}`, Ep = `#define DISTANCE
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
}`, bp = `#define DISTANCE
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
}`, Tp = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`, Ap = `uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, wp = `uniform float scale;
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
}`, Rp = `uniform vec3 diffuse;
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
}`, Cp = `#include <common>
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
}`, Pp = `uniform vec3 diffuse;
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
}`, Lp = `#define LAMBERT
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
}`, Dp = `#define LAMBERT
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
}`, Ip = `#define MATCAP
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
}`, Up = `#define MATCAP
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
}`, Np = `#define NORMAL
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
}`, Fp = `#define NORMAL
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
}`, Op = `#define PHONG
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
}`, Bp = `#define PHONG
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
}`, zp = `#define STANDARD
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
}`, kp = `#define STANDARD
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
}`, Hp = `#define TOON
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
}`, Gp = `#define TOON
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
}`, Vp = `uniform float size;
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
}`, Wp = `uniform vec3 diffuse;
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
}`, Xp = `#include <common>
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
}`, qp = `uniform vec3 color;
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
}`, Yp = `uniform float rotation;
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
}`, $p = `uniform vec3 diffuse;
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
}`, Jt = {
  alphahash_fragment: gf,
  alphahash_pars_fragment: _f,
  alphamap_fragment: vf,
  alphamap_pars_fragment: xf,
  alphatest_fragment: Mf,
  alphatest_pars_fragment: yf,
  aomap_fragment: Sf,
  aomap_pars_fragment: Ef,
  batching_pars_vertex: bf,
  batching_vertex: Tf,
  begin_vertex: Af,
  beginnormal_vertex: wf,
  bsdfs: Rf,
  iridescence_fragment: Cf,
  bumpmap_pars_fragment: Pf,
  clipping_planes_fragment: Lf,
  clipping_planes_pars_fragment: Df,
  clipping_planes_pars_vertex: If,
  clipping_planes_vertex: Uf,
  color_fragment: Nf,
  color_pars_fragment: Ff,
  color_pars_vertex: Of,
  color_vertex: Bf,
  common: zf,
  cube_uv_reflection_fragment: kf,
  defaultnormal_vertex: Hf,
  displacementmap_pars_vertex: Gf,
  displacementmap_vertex: Vf,
  emissivemap_fragment: Wf,
  emissivemap_pars_fragment: Xf,
  colorspace_fragment: qf,
  colorspace_pars_fragment: Yf,
  envmap_fragment: $f,
  envmap_common_pars_fragment: Kf,
  envmap_pars_fragment: Zf,
  envmap_pars_vertex: Jf,
  envmap_physical_pars_fragment: cd,
  envmap_vertex: Qf,
  fog_vertex: jf,
  fog_pars_vertex: td,
  fog_fragment: ed,
  fog_pars_fragment: nd,
  gradientmap_pars_fragment: id,
  lightmap_pars_fragment: rd,
  lights_lambert_fragment: sd,
  lights_lambert_pars_fragment: ad,
  lights_pars_begin: od,
  lights_toon_fragment: ld,
  lights_toon_pars_fragment: ud,
  lights_phong_fragment: hd,
  lights_phong_pars_fragment: fd,
  lights_physical_fragment: dd,
  lights_physical_pars_fragment: pd,
  lights_fragment_begin: md,
  lights_fragment_maps: gd,
  lights_fragment_end: _d,
  logdepthbuf_fragment: vd,
  logdepthbuf_pars_fragment: xd,
  logdepthbuf_pars_vertex: Md,
  logdepthbuf_vertex: yd,
  map_fragment: Sd,
  map_pars_fragment: Ed,
  map_particle_fragment: bd,
  map_particle_pars_fragment: Td,
  metalnessmap_fragment: Ad,
  metalnessmap_pars_fragment: wd,
  morphinstance_vertex: Rd,
  morphcolor_vertex: Cd,
  morphnormal_vertex: Pd,
  morphtarget_pars_vertex: Ld,
  morphtarget_vertex: Dd,
  normal_fragment_begin: Id,
  normal_fragment_maps: Ud,
  normal_pars_fragment: Nd,
  normal_pars_vertex: Fd,
  normal_vertex: Od,
  normalmap_pars_fragment: Bd,
  clearcoat_normal_fragment_begin: zd,
  clearcoat_normal_fragment_maps: kd,
  clearcoat_pars_fragment: Hd,
  iridescence_pars_fragment: Gd,
  opaque_fragment: Vd,
  packing: Wd,
  premultiplied_alpha_fragment: Xd,
  project_vertex: qd,
  dithering_fragment: Yd,
  dithering_pars_fragment: $d,
  roughnessmap_fragment: Kd,
  roughnessmap_pars_fragment: Zd,
  shadowmap_pars_fragment: Jd,
  shadowmap_pars_vertex: Qd,
  shadowmap_vertex: jd,
  shadowmask_pars_fragment: tp,
  skinbase_vertex: ep,
  skinning_pars_vertex: np,
  skinning_vertex: ip,
  skinnormal_vertex: rp,
  specularmap_fragment: sp,
  specularmap_pars_fragment: ap,
  tonemapping_fragment: op,
  tonemapping_pars_fragment: cp,
  transmission_fragment: lp,
  transmission_pars_fragment: up,
  uv_pars_fragment: hp,
  uv_pars_vertex: fp,
  uv_vertex: dp,
  worldpos_vertex: pp,
  background_vert: mp,
  background_frag: gp,
  backgroundCube_vert: _p,
  backgroundCube_frag: vp,
  cube_vert: xp,
  cube_frag: Mp,
  depth_vert: yp,
  depth_frag: Sp,
  distanceRGBA_vert: Ep,
  distanceRGBA_frag: bp,
  equirect_vert: Tp,
  equirect_frag: Ap,
  linedashed_vert: wp,
  linedashed_frag: Rp,
  meshbasic_vert: Cp,
  meshbasic_frag: Pp,
  meshlambert_vert: Lp,
  meshlambert_frag: Dp,
  meshmatcap_vert: Ip,
  meshmatcap_frag: Up,
  meshnormal_vert: Np,
  meshnormal_frag: Fp,
  meshphong_vert: Op,
  meshphong_frag: Bp,
  meshphysical_vert: zp,
  meshphysical_frag: kp,
  meshtoon_vert: Hp,
  meshtoon_frag: Gp,
  points_vert: Vp,
  points_frag: Wp,
  shadow_vert: Xp,
  shadow_frag: qp,
  sprite_vert: Yp,
  sprite_frag: $p
}, Pt = {
  common: {
    diffuse: { value: /* @__PURE__ */ new jt(16777215) },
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
    fogColor: { value: /* @__PURE__ */ new jt(16777215) }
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
    diffuse: { value: /* @__PURE__ */ new jt(16777215) },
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
    diffuse: { value: /* @__PURE__ */ new jt(16777215) },
    opacity: { value: 1 },
    center: { value: /* @__PURE__ */ new qt(0.5, 0.5) },
    rotation: { value: 0 },
    map: { value: null },
    mapTransform: { value: /* @__PURE__ */ new Kt() },
    alphaMap: { value: null },
    alphaMapTransform: { value: /* @__PURE__ */ new Kt() },
    alphaTest: { value: 0 }
  }
}, xn = {
  basic: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.common,
      Pt.specularmap,
      Pt.envmap,
      Pt.aomap,
      Pt.lightmap,
      Pt.fog
    ]),
    vertexShader: Jt.meshbasic_vert,
    fragmentShader: Jt.meshbasic_frag
  },
  lambert: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.common,
      Pt.specularmap,
      Pt.envmap,
      Pt.aomap,
      Pt.lightmap,
      Pt.emissivemap,
      Pt.bumpmap,
      Pt.normalmap,
      Pt.displacementmap,
      Pt.fog,
      Pt.lights,
      {
        emissive: { value: /* @__PURE__ */ new jt(0) }
      }
    ]),
    vertexShader: Jt.meshlambert_vert,
    fragmentShader: Jt.meshlambert_frag
  },
  phong: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.common,
      Pt.specularmap,
      Pt.envmap,
      Pt.aomap,
      Pt.lightmap,
      Pt.emissivemap,
      Pt.bumpmap,
      Pt.normalmap,
      Pt.displacementmap,
      Pt.fog,
      Pt.lights,
      {
        emissive: { value: /* @__PURE__ */ new jt(0) },
        specular: { value: /* @__PURE__ */ new jt(1118481) },
        shininess: { value: 30 }
      }
    ]),
    vertexShader: Jt.meshphong_vert,
    fragmentShader: Jt.meshphong_frag
  },
  standard: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.common,
      Pt.envmap,
      Pt.aomap,
      Pt.lightmap,
      Pt.emissivemap,
      Pt.bumpmap,
      Pt.normalmap,
      Pt.displacementmap,
      Pt.roughnessmap,
      Pt.metalnessmap,
      Pt.fog,
      Pt.lights,
      {
        emissive: { value: /* @__PURE__ */ new jt(0) },
        roughness: { value: 1 },
        metalness: { value: 0 },
        envMapIntensity: { value: 1 }
      }
    ]),
    vertexShader: Jt.meshphysical_vert,
    fragmentShader: Jt.meshphysical_frag
  },
  toon: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.common,
      Pt.aomap,
      Pt.lightmap,
      Pt.emissivemap,
      Pt.bumpmap,
      Pt.normalmap,
      Pt.displacementmap,
      Pt.gradientmap,
      Pt.fog,
      Pt.lights,
      {
        emissive: { value: /* @__PURE__ */ new jt(0) }
      }
    ]),
    vertexShader: Jt.meshtoon_vert,
    fragmentShader: Jt.meshtoon_frag
  },
  matcap: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.common,
      Pt.bumpmap,
      Pt.normalmap,
      Pt.displacementmap,
      Pt.fog,
      {
        matcap: { value: null }
      }
    ]),
    vertexShader: Jt.meshmatcap_vert,
    fragmentShader: Jt.meshmatcap_frag
  },
  points: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.points,
      Pt.fog
    ]),
    vertexShader: Jt.points_vert,
    fragmentShader: Jt.points_frag
  },
  dashed: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.common,
      Pt.fog,
      {
        scale: { value: 1 },
        dashSize: { value: 1 },
        totalSize: { value: 2 }
      }
    ]),
    vertexShader: Jt.linedashed_vert,
    fragmentShader: Jt.linedashed_frag
  },
  depth: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.common,
      Pt.displacementmap
    ]),
    vertexShader: Jt.depth_vert,
    fragmentShader: Jt.depth_frag
  },
  normal: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.common,
      Pt.bumpmap,
      Pt.normalmap,
      Pt.displacementmap,
      {
        opacity: { value: 1 }
      }
    ]),
    vertexShader: Jt.meshnormal_vert,
    fragmentShader: Jt.meshnormal_frag
  },
  sprite: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.sprite,
      Pt.fog
    ]),
    vertexShader: Jt.sprite_vert,
    fragmentShader: Jt.sprite_frag
  },
  background: {
    uniforms: {
      uvTransform: { value: /* @__PURE__ */ new Kt() },
      t2D: { value: null },
      backgroundIntensity: { value: 1 }
    },
    vertexShader: Jt.background_vert,
    fragmentShader: Jt.background_frag
  },
  backgroundCube: {
    uniforms: {
      envMap: { value: null },
      flipEnvMap: { value: -1 },
      backgroundBlurriness: { value: 0 },
      backgroundIntensity: { value: 1 },
      backgroundRotation: { value: /* @__PURE__ */ new Kt() }
    },
    vertexShader: Jt.backgroundCube_vert,
    fragmentShader: Jt.backgroundCube_frag
  },
  cube: {
    uniforms: {
      tCube: { value: null },
      tFlip: { value: -1 },
      opacity: { value: 1 }
    },
    vertexShader: Jt.cube_vert,
    fragmentShader: Jt.cube_frag
  },
  equirect: {
    uniforms: {
      tEquirect: { value: null }
    },
    vertexShader: Jt.equirect_vert,
    fragmentShader: Jt.equirect_frag
  },
  distanceRGBA: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.common,
      Pt.displacementmap,
      {
        referencePosition: { value: /* @__PURE__ */ new X() },
        nearDistance: { value: 1 },
        farDistance: { value: 1e3 }
      }
    ]),
    vertexShader: Jt.distanceRGBA_vert,
    fragmentShader: Jt.distanceRGBA_frag
  },
  shadow: {
    uniforms: /* @__PURE__ */ Fe([
      Pt.lights,
      Pt.fog,
      {
        color: { value: /* @__PURE__ */ new jt(0) },
        opacity: { value: 1 }
      }
    ]),
    vertexShader: Jt.shadow_vert,
    fragmentShader: Jt.shadow_frag
  }
};
xn.physical = {
  uniforms: /* @__PURE__ */ Fe([
    xn.standard.uniforms,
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
      sheenColor: { value: /* @__PURE__ */ new jt(0) },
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
      attenuationColor: { value: /* @__PURE__ */ new jt(0) },
      specularColor: { value: /* @__PURE__ */ new jt(1, 1, 1) },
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
  vertexShader: Jt.meshphysical_vert,
  fragmentShader: Jt.meshphysical_frag
};
const Cs = { r: 0, b: 0, g: 0 }, vi = /* @__PURE__ */ new Hn(), Kp = /* @__PURE__ */ new me();
function Zp(i, t, e, n, r, s, a) {
  const o = new jt(0);
  let c = s === !0 ? 0 : 1, l, u, d = null, p = 0, f = null;
  function g(E) {
    let b = E.isScene === !0 ? E.background : null;
    return b && b.isTexture && (b = (E.backgroundBlurriness > 0 ? e : t).get(b)), b;
  }
  function M(E) {
    let b = !1;
    const h = g(E);
    h === null ? m(o, c) : h && h.isColor && (m(h, 1), b = !0);
    const v = i.xr.getEnvironmentBlendMode();
    v === "additive" ? n.buffers.color.setClear(0, 0, 0, 1, a) : v === "alpha-blend" && n.buffers.color.setClear(0, 0, 0, 0, a), (i.autoClear || b) && (n.buffers.depth.setTest(!0), n.buffers.depth.setMask(!0), n.buffers.color.setMask(!0), i.clear(i.autoClearColor, i.autoClearDepth, i.autoClearStencil));
  }
  function _(E, b) {
    const h = g(b);
    h && (h.isCubeTexture || h.mapping === Ks) ? (u === void 0 && (u = new Me(
      new ss(1, 1, 1),
      new rn({
        name: "BackgroundCubeMaterial",
        uniforms: fr(xn.backgroundCube.uniforms),
        vertexShader: xn.backgroundCube.vertexShader,
        fragmentShader: xn.backgroundCube.fragmentShader,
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
    }), r.update(u)), vi.copy(b.backgroundRotation), vi.x *= -1, vi.y *= -1, vi.z *= -1, h.isCubeTexture && h.isRenderTargetTexture === !1 && (vi.y *= -1, vi.z *= -1), u.material.uniforms.envMap.value = h, u.material.uniforms.flipEnvMap.value = h.isCubeTexture && h.isRenderTargetTexture === !1 ? -1 : 1, u.material.uniforms.backgroundBlurriness.value = b.backgroundBlurriness, u.material.uniforms.backgroundIntensity.value = b.backgroundIntensity, u.material.uniforms.backgroundRotation.value.setFromMatrix4(Kp.makeRotationFromEuler(vi)), u.material.toneMapped = re.getTransfer(h.colorSpace) !== oe, (d !== h || p !== h.version || f !== i.toneMapping) && (u.material.needsUpdate = !0, d = h, p = h.version, f = i.toneMapping), u.layers.enableAll(), E.unshift(u, u.geometry, u.material, 0, 0, null)) : h && h.isTexture && (l === void 0 && (l = new Me(
      new Ni(2, 2),
      new rn({
        name: "BackgroundMaterial",
        uniforms: fr(xn.background.uniforms),
        vertexShader: xn.background.vertexShader,
        fragmentShader: xn.background.fragmentShader,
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
    }), r.update(l)), l.material.uniforms.t2D.value = h, l.material.uniforms.backgroundIntensity.value = b.backgroundIntensity, l.material.toneMapped = re.getTransfer(h.colorSpace) !== oe, h.matrixAutoUpdate === !0 && h.updateMatrix(), l.material.uniforms.uvTransform.value.copy(h.matrix), (d !== h || p !== h.version || f !== i.toneMapping) && (l.material.needsUpdate = !0, d = h, p = h.version, f = i.toneMapping), l.layers.enableAll(), E.unshift(l, l.geometry, l.material, 0, 0, null));
  }
  function m(E, b) {
    E.getRGB(Cs, Ul(i)), n.buffers.color.setClear(Cs.r, Cs.g, Cs.b, b, a);
  }
  function T() {
    u !== void 0 && (u.geometry.dispose(), u.material.dispose(), u = void 0), l !== void 0 && (l.geometry.dispose(), l.material.dispose(), l = void 0);
  }
  return {
    getClearColor: function() {
      return o;
    },
    setClearColor: function(E, b = 1) {
      o.set(E), c = b, m(o, c);
    },
    getClearAlpha: function() {
      return c;
    },
    setClearAlpha: function(E) {
      c = E, m(o, c);
    },
    render: M,
    addToRenderList: _,
    dispose: T
  };
}
function Jp(i, t) {
  const e = i.getParameter(i.MAX_VERTEX_ATTRIBS), n = {}, r = p(null);
  let s = r, a = !1;
  function o(S, R, P, B, L) {
    let N = !1;
    const O = d(B, P, R);
    s !== O && (s = O, l(s.object)), N = f(S, B, P, L), N && g(S, B, P, L), L !== null && t.update(L, i.ELEMENT_ARRAY_BUFFER), (N || a) && (a = !1, b(S, R, P, B), L !== null && i.bindBuffer(i.ELEMENT_ARRAY_BUFFER, t.get(L).buffer));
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
  function d(S, R, P) {
    const B = P.wireframe === !0;
    let L = n[S.id];
    L === void 0 && (L = {}, n[S.id] = L);
    let N = L[R.id];
    N === void 0 && (N = {}, L[R.id] = N);
    let O = N[B];
    return O === void 0 && (O = p(c()), N[B] = O), O;
  }
  function p(S) {
    const R = [], P = [], B = [];
    for (let L = 0; L < e; L++)
      R[L] = 0, P[L] = 0, B[L] = 0;
    return {
      // for backward compatibility on non-VAO support browser
      geometry: null,
      program: null,
      wireframe: !1,
      newAttributes: R,
      enabledAttributes: P,
      attributeDivisors: B,
      object: S,
      attributes: {},
      index: null
    };
  }
  function f(S, R, P, B) {
    const L = s.attributes, N = R.attributes;
    let O = 0;
    const Y = P.getAttributes();
    for (const D in Y)
      if (Y[D].location >= 0) {
        const F = L[D];
        let z = N[D];
        if (z === void 0 && (D === "instanceMatrix" && S.instanceMatrix && (z = S.instanceMatrix), D === "instanceColor" && S.instanceColor && (z = S.instanceColor)), F === void 0 || F.attribute !== z || z && F.data !== z.data) return !0;
        O++;
      }
    return s.attributesNum !== O || s.index !== B;
  }
  function g(S, R, P, B) {
    const L = {}, N = R.attributes;
    let O = 0;
    const Y = P.getAttributes();
    for (const D in Y)
      if (Y[D].location >= 0) {
        let F = N[D];
        F === void 0 && (D === "instanceMatrix" && S.instanceMatrix && (F = S.instanceMatrix), D === "instanceColor" && S.instanceColor && (F = S.instanceColor));
        const z = {};
        z.attribute = F, F && F.data && (z.data = F.data), L[D] = z, O++;
      }
    s.attributes = L, s.attributesNum = O, s.index = B;
  }
  function M() {
    const S = s.newAttributes;
    for (let R = 0, P = S.length; R < P; R++)
      S[R] = 0;
  }
  function _(S) {
    m(S, 0);
  }
  function m(S, R) {
    const P = s.newAttributes, B = s.enabledAttributes, L = s.attributeDivisors;
    P[S] = 1, B[S] === 0 && (i.enableVertexAttribArray(S), B[S] = 1), L[S] !== R && (i.vertexAttribDivisor(S, R), L[S] = R);
  }
  function T() {
    const S = s.newAttributes, R = s.enabledAttributes;
    for (let P = 0, B = R.length; P < B; P++)
      R[P] !== S[P] && (i.disableVertexAttribArray(P), R[P] = 0);
  }
  function E(S, R, P, B, L, N, O) {
    O === !0 ? i.vertexAttribIPointer(S, R, P, L, N) : i.vertexAttribPointer(S, R, P, B, L, N);
  }
  function b(S, R, P, B) {
    M();
    const L = B.attributes, N = P.getAttributes(), O = R.defaultAttributeValues;
    for (const Y in N) {
      const D = N[Y];
      if (D.location >= 0) {
        let k = L[Y];
        if (k === void 0 && (Y === "instanceMatrix" && S.instanceMatrix && (k = S.instanceMatrix), Y === "instanceColor" && S.instanceColor && (k = S.instanceColor)), k !== void 0) {
          const F = k.normalized, z = k.itemSize, W = t.get(k);
          if (W === void 0) continue;
          const ot = W.buffer, Et = W.type, At = W.bytesPerElement, J = Et === i.INT || Et === i.UNSIGNED_INT || k.gpuType === ko;
          if (k.isInterleavedBufferAttribute) {
            const nt = k.data, ft = nt.stride, Ft = k.offset;
            if (nt.isInstancedInterleavedBuffer) {
              for (let tt = 0; tt < D.locationSize; tt++)
                m(D.location + tt, nt.meshPerAttribute);
              S.isInstancedMesh !== !0 && B._maxInstanceCount === void 0 && (B._maxInstanceCount = nt.meshPerAttribute * nt.count);
            } else
              for (let tt = 0; tt < D.locationSize; tt++)
                _(D.location + tt);
            i.bindBuffer(i.ARRAY_BUFFER, ot);
            for (let tt = 0; tt < D.locationSize; tt++)
              E(
                D.location + tt,
                z / D.locationSize,
                Et,
                F,
                ft * At,
                (Ft + z / D.locationSize * tt) * At,
                J
              );
          } else {
            if (k.isInstancedBufferAttribute) {
              for (let nt = 0; nt < D.locationSize; nt++)
                m(D.location + nt, k.meshPerAttribute);
              S.isInstancedMesh !== !0 && B._maxInstanceCount === void 0 && (B._maxInstanceCount = k.meshPerAttribute * k.count);
            } else
              for (let nt = 0; nt < D.locationSize; nt++)
                _(D.location + nt);
            i.bindBuffer(i.ARRAY_BUFFER, ot);
            for (let nt = 0; nt < D.locationSize; nt++)
              E(
                D.location + nt,
                z / D.locationSize,
                Et,
                F,
                z * At,
                z / D.locationSize * nt * At,
                J
              );
          }
        } else if (O !== void 0) {
          const F = O[Y];
          if (F !== void 0)
            switch (F.length) {
              case 2:
                i.vertexAttrib2fv(D.location, F);
                break;
              case 3:
                i.vertexAttrib3fv(D.location, F);
                break;
              case 4:
                i.vertexAttrib4fv(D.location, F);
                break;
              default:
                i.vertexAttrib1fv(D.location, F);
            }
        }
      }
    }
    T();
  }
  function h() {
    A();
    for (const S in n) {
      const R = n[S];
      for (const P in R) {
        const B = R[P];
        for (const L in B)
          u(B[L].object), delete B[L];
        delete R[P];
      }
      delete n[S];
    }
  }
  function v(S) {
    if (n[S.id] === void 0) return;
    const R = n[S.id];
    for (const P in R) {
      const B = R[P];
      for (const L in B)
        u(B[L].object), delete B[L];
      delete R[P];
    }
    delete n[S.id];
  }
  function x(S) {
    for (const R in n) {
      const P = n[R];
      if (P[S.id] === void 0) continue;
      const B = P[S.id];
      for (const L in B)
        u(B[L].object), delete B[L];
      delete P[S.id];
    }
  }
  function A() {
    y(), a = !0, s !== r && (s = r, l(s.object));
  }
  function y() {
    r.geometry = null, r.program = null, r.wireframe = !1;
  }
  return {
    setup: o,
    reset: A,
    resetDefaultState: y,
    dispose: h,
    releaseStatesOfGeometry: v,
    releaseStatesOfProgram: x,
    initAttributes: M,
    enableAttribute: _,
    disableUnusedAttributes: T
  };
}
function Qp(i, t, e) {
  let n;
  function r(l) {
    n = l;
  }
  function s(l, u) {
    i.drawArrays(n, l, u), e.update(u, n, 1);
  }
  function a(l, u, d) {
    d !== 0 && (i.drawArraysInstanced(n, l, u, d), e.update(u, n, d));
  }
  function o(l, u, d) {
    if (d === 0) return;
    t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n, l, 0, u, 0, d);
    let f = 0;
    for (let g = 0; g < d; g++)
      f += u[g];
    e.update(f, n, 1);
  }
  function c(l, u, d, p) {
    if (d === 0) return;
    const f = t.get("WEBGL_multi_draw");
    if (f === null)
      for (let g = 0; g < l.length; g++)
        a(l[g], u[g], p[g]);
    else {
      f.multiDrawArraysInstancedWEBGL(n, l, 0, u, 0, p, 0, d);
      let g = 0;
      for (let M = 0; M < d; M++)
        g += u[M] * p[M];
      e.update(g, n, 1);
    }
  }
  this.setMode = r, this.render = s, this.renderInstances = a, this.renderMultiDraw = o, this.renderMultiDrawInstances = c;
}
function jp(i, t, e, n) {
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
    return !(x !== gn && n.convert(x) !== i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT));
  }
  function o(x) {
    const A = x === es && (t.has("EXT_color_buffer_half_float") || t.has("EXT_color_buffer_float"));
    return !(x !== kn && n.convert(x) !== i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE) && // Edge and Chrome Mac < 52 (#9513)
    x !== Sn && !A);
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
  const d = e.logarithmicDepthBuffer === !0, p = e.reversedDepthBuffer === !0 && t.has("EXT_clip_control"), f = i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS), g = i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS), M = i.getParameter(i.MAX_TEXTURE_SIZE), _ = i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE), m = i.getParameter(i.MAX_VERTEX_ATTRIBS), T = i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS), E = i.getParameter(i.MAX_VARYING_VECTORS), b = i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS), h = g > 0, v = i.getParameter(i.MAX_SAMPLES);
  return {
    isWebGL2: !0,
    // keeping this for backwards compatibility
    getMaxAnisotropy: s,
    getMaxPrecision: c,
    textureFormatReadable: a,
    textureTypeReadable: o,
    precision: l,
    logarithmicDepthBuffer: d,
    reversedDepthBuffer: p,
    maxTextures: f,
    maxVertexTextures: g,
    maxTextureSize: M,
    maxCubemapSize: _,
    maxAttributes: m,
    maxVertexUniforms: T,
    maxVaryings: E,
    maxFragmentUniforms: b,
    vertexTextures: h,
    maxSamples: v
  };
}
function t0(i) {
  const t = this;
  let e = null, n = 0, r = !1, s = !1;
  const a = new yi(), o = new Kt(), c = { value: null, needsUpdate: !1 };
  this.uniform = c, this.numPlanes = 0, this.numIntersection = 0, this.init = function(d, p) {
    const f = d.length !== 0 || p || // enable state of previous frame - the clipping code has to
    // run another frame in order to reset the state:
    n !== 0 || r;
    return r = p, n = d.length, f;
  }, this.beginShadows = function() {
    s = !0, u(null);
  }, this.endShadows = function() {
    s = !1;
  }, this.setGlobalState = function(d, p) {
    e = u(d, p, 0);
  }, this.setState = function(d, p, f) {
    const g = d.clippingPlanes, M = d.clipIntersection, _ = d.clipShadows, m = i.get(d);
    if (!r || g === null || g.length === 0 || s && !_)
      s ? u(null) : l();
    else {
      const T = s ? 0 : n, E = T * 4;
      let b = m.clippingState || null;
      c.value = b, b = u(g, p, E, f);
      for (let h = 0; h !== E; ++h)
        b[h] = e[h];
      m.clippingState = b, this.numIntersection = M ? this.numPlanes : 0, this.numPlanes += T;
    }
  };
  function l() {
    c.value !== e && (c.value = e, c.needsUpdate = n > 0), t.numPlanes = n, t.numIntersection = 0;
  }
  function u(d, p, f, g) {
    const M = d !== null ? d.length : 0;
    let _ = null;
    if (M !== 0) {
      if (_ = c.value, g !== !0 || _ === null) {
        const m = f + M * 4, T = p.matrixWorldInverse;
        o.getNormalMatrix(T), (_ === null || _.length < m) && (_ = new Float32Array(m));
        for (let E = 0, b = f; E !== M; ++E, b += 4)
          a.copy(d[E]).applyMatrix4(T, o), a.normal.toArray(_, b), _[b + 3] = a.constant;
      }
      c.value = _, c.needsUpdate = !0;
    }
    return t.numPlanes = M, t.numIntersection = 0, _;
  }
}
function e0(i) {
  let t = /* @__PURE__ */ new WeakMap();
  function e(a, o) {
    return o === ja ? a.mapping = lr : o === to && (a.mapping = ur), a;
  }
  function n(a) {
    if (a && a.isTexture) {
      const o = a.mapping;
      if (o === ja || o === to)
        if (t.has(a)) {
          const c = t.get(a).texture;
          return e(c, a.mapping);
        } else {
          const c = a.image;
          if (c && c.height > 0) {
            const l = new zh(c.height);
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
const rr = 4, Nc = [0.125, 0.215, 0.35, 0.446, 0.526, 0.582], Ti = 20, Ua = /* @__PURE__ */ new ff(), Fc = /* @__PURE__ */ new jt();
let Na = null, Fa = 0, Oa = 0, Ba = !1;
const Si = (1 + Math.sqrt(5)) / 2, tr = 1 / Si, Oc = [
  /* @__PURE__ */ new X(-Si, tr, 0),
  /* @__PURE__ */ new X(Si, tr, 0),
  /* @__PURE__ */ new X(-tr, 0, Si),
  /* @__PURE__ */ new X(tr, 0, Si),
  /* @__PURE__ */ new X(0, Si, -tr),
  /* @__PURE__ */ new X(0, Si, tr),
  /* @__PURE__ */ new X(-1, 1, -1),
  /* @__PURE__ */ new X(1, 1, -1),
  /* @__PURE__ */ new X(-1, 1, 1),
  /* @__PURE__ */ new X(1, 1, 1)
], n0 = /* @__PURE__ */ new X();
class Bc {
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
      position: o = n0
    } = s;
    Na = this._renderer.getRenderTarget(), Fa = this._renderer.getActiveCubeFace(), Oa = this._renderer.getActiveMipmapLevel(), Ba = this._renderer.xr.enabled, this._renderer.xr.enabled = !1, this._setSize(a);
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
    this._cubemapMaterial === null && (this._cubemapMaterial = Hc(), this._compileMaterial(this._cubemapMaterial));
  }
  /**
   * Pre-compiles the equirectangular shader. You can get faster start-up by invoking this method during
   * your texture's network fetch for increased concurrency.
   */
  compileEquirectangularShader() {
    this._equirectMaterial === null && (this._equirectMaterial = kc(), this._compileMaterial(this._equirectMaterial));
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
    this._renderer.setRenderTarget(Na, Fa, Oa), this._renderer.xr.enabled = Ba, t.scissorTest = !1, Ps(t, 0, 0, t.width, t.height);
  }
  _fromTexture(t, e) {
    t.mapping === lr || t.mapping === ur ? this._setSize(t.image.length === 0 ? 16 : t.image[0].width || t.image[0].image.width) : this._setSize(t.image.width / 4), Na = this._renderer.getRenderTarget(), Fa = this._renderer.getActiveCubeFace(), Oa = this._renderer.getActiveMipmapLevel(), Ba = this._renderer.xr.enabled, this._renderer.xr.enabled = !1;
    const n = e || this._allocateTargets();
    return this._textureToCubeUV(t, n), this._applyPMREM(n), this._cleanup(n), n;
  }
  _allocateTargets() {
    const t = 3 * Math.max(this._cubeSize, 112), e = 4 * this._cubeSize, n = {
      magFilter: yn,
      minFilter: yn,
      generateMipmaps: !1,
      type: es,
      format: gn,
      colorSpace: hr,
      depthBuffer: !1
    }, r = zc(t, e, n);
    if (this._pingPongRenderTarget === null || this._pingPongRenderTarget.width !== t || this._pingPongRenderTarget.height !== e) {
      this._pingPongRenderTarget !== null && this._dispose(), this._pingPongRenderTarget = zc(t, e, n);
      const { _lodMax: s } = this;
      ({ sizeLods: this._sizeLods, lodPlanes: this._lodPlanes, sigmas: this._sigmas } = i0(s)), this._blurMaterial = r0(s, t, e);
    }
    return r;
  }
  _compileMaterial(t) {
    const e = new Me(this._lodPlanes[0], t);
    this._renderer.compile(e, Ua);
  }
  _sceneToCubeUV(t, e, n, r, s) {
    const c = new tn(90, 1, e, n), l = [1, -1, 1, 1, 1, 1], u = [1, 1, 1, -1, -1, -1], d = this._renderer, p = d.autoClear, f = d.toneMapping;
    d.getClearColor(Fc), d.toneMapping = oi, d.autoClear = !1, d.state.buffers.depth.getReversed() && (d.setRenderTarget(r), d.clearDepth(), d.setRenderTarget(null));
    const M = new Li({
      name: "PMREM.Background",
      side: Ve,
      depthWrite: !1,
      depthTest: !1
    }), _ = new Me(new ss(), M);
    let m = !1;
    const T = t.background;
    T ? T.isColor && (M.color.copy(T), t.background = null, m = !0) : (M.color.copy(Fc), m = !0);
    for (let E = 0; E < 6; E++) {
      const b = E % 3;
      b === 0 ? (c.up.set(0, l[E], 0), c.position.set(s.x, s.y, s.z), c.lookAt(s.x + u[E], s.y, s.z)) : b === 1 ? (c.up.set(0, 0, l[E]), c.position.set(s.x, s.y, s.z), c.lookAt(s.x, s.y + u[E], s.z)) : (c.up.set(0, l[E], 0), c.position.set(s.x, s.y, s.z), c.lookAt(s.x, s.y, s.z + u[E]));
      const h = this._cubeSize;
      Ps(r, b * h, E > 2 ? h : 0, h, h), d.setRenderTarget(r), m && d.render(_, c), d.render(t, c);
    }
    _.geometry.dispose(), _.material.dispose(), d.toneMapping = f, d.autoClear = p, t.background = T;
  }
  _textureToCubeUV(t, e) {
    const n = this._renderer, r = t.mapping === lr || t.mapping === ur;
    r ? (this._cubemapMaterial === null && (this._cubemapMaterial = Hc()), this._cubemapMaterial.uniforms.flipEnvMap.value = t.isRenderTargetTexture === !1 ? -1 : 1) : this._equirectMaterial === null && (this._equirectMaterial = kc());
    const s = r ? this._cubemapMaterial : this._equirectMaterial, a = new Me(this._lodPlanes[0], s), o = s.uniforms;
    o.envMap.value = t;
    const c = this._cubeSize;
    Ps(e, 0, 0, 3 * c, 2 * c), n.setRenderTarget(e), n.render(a, Ua);
  }
  _applyPMREM(t) {
    const e = this._renderer, n = e.autoClear;
    e.autoClear = !1;
    const r = this._lodPlanes.length;
    for (let s = 1; s < r; s++) {
      const a = Math.sqrt(this._sigmas[s] * this._sigmas[s] - this._sigmas[s - 1] * this._sigmas[s - 1]), o = Oc[(r - s - 1) % Oc.length];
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
    const u = 3, d = new Me(this._lodPlanes[r], l), p = l.uniforms, f = this._sizeLods[n] - 1, g = isFinite(s) ? Math.PI / (2 * f) : 2 * Math.PI / (2 * Ti - 1), M = s / g, _ = isFinite(s) ? 1 + Math.floor(u * M) : Ti;
    _ > Ti && console.warn(`sigmaRadians, ${s}, is too large and will clip, as it requested ${_} samples when the maximum is set to ${Ti}`);
    const m = [];
    let T = 0;
    for (let x = 0; x < Ti; ++x) {
      const A = x / M, y = Math.exp(-A * A / 2);
      m.push(y), x === 0 ? T += y : x < _ && (T += 2 * y);
    }
    for (let x = 0; x < m.length; x++)
      m[x] = m[x] / T;
    p.envMap.value = t.texture, p.samples.value = _, p.weights.value = m, p.latitudinal.value = a === "latitudinal", o && (p.poleAxis.value = o);
    const { _lodMax: E } = this;
    p.dTheta.value = g, p.mipInt.value = E - n;
    const b = this._sizeLods[r], h = 3 * b * (r > E - rr ? r - E + rr : 0), v = 4 * (this._cubeSize - b);
    Ps(e, h, v, 3 * b, 2 * b), c.setRenderTarget(e), c.render(d, Ua);
  }
}
function i0(i) {
  const t = [], e = [], n = [];
  let r = i;
  const s = i - rr + 1 + Nc.length;
  for (let a = 0; a < s; a++) {
    const o = Math.pow(2, r);
    e.push(o);
    let c = 1 / o;
    a > i - rr ? c = Nc[a - i + rr - 1] : a === 0 && (c = 0), n.push(c);
    const l = 1 / (o - 2), u = -l, d = 1 + l, p = [u, u, d, u, d, d, u, u, d, d, u, d], f = 6, g = 6, M = 3, _ = 2, m = 1, T = new Float32Array(M * g * f), E = new Float32Array(_ * g * f), b = new Float32Array(m * g * f);
    for (let v = 0; v < f; v++) {
      const x = v % 3 * 2 / 3 - 1, A = v > 2 ? 0 : -1, y = [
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
      T.set(y, M * g * v), E.set(p, _ * g * v);
      const S = [v, v, v, v, v, v];
      b.set(S, m * g * v);
    }
    const h = new sn();
    h.setAttribute("position", new nn(T, M)), h.setAttribute("uv", new nn(E, _)), h.setAttribute("faceIndex", new nn(b, m)), t.push(h), r > rr && r--;
  }
  return { lodPlanes: t, sizeLods: e, sigmas: n };
}
function zc(i, t, e) {
  const n = new Pi(i, t, e);
  return n.texture.mapping = Ks, n.texture.name = "PMREM.cubeUv", n.scissorTest = !0, n;
}
function Ps(i, t, e, n, r) {
  i.viewport.set(t, e, n, r), i.scissor.set(t, e, n, r);
}
function r0(i, t, e) {
  const n = new Float32Array(Ti), r = new X(0, 1, 0);
  return new rn({
    name: "SphericalGaussianBlur",
    defines: {
      n: Ti,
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
    vertexShader: Zo(),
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
function kc() {
  return new rn({
    name: "EquirectangularToCubeUV",
    uniforms: {
      envMap: { value: null }
    },
    vertexShader: Zo(),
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
function Hc() {
  return new rn({
    name: "CubemapToCubeUV",
    uniforms: {
      envMap: { value: null },
      flipEnvMap: { value: -1 }
    },
    vertexShader: Zo(),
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
function Zo() {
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
function s0(i) {
  let t = /* @__PURE__ */ new WeakMap(), e = null;
  function n(o) {
    if (o && o.isTexture) {
      const c = o.mapping, l = c === ja || c === to, u = c === lr || c === ur;
      if (l || u) {
        let d = t.get(o);
        const p = d !== void 0 ? d.texture.pmremVersion : 0;
        if (o.isRenderTargetTexture && o.pmremVersion !== p)
          return e === null && (e = new Bc(i)), d = l ? e.fromEquirectangular(o, d) : e.fromCubemap(o, d), d.texture.pmremVersion = o.pmremVersion, t.set(o, d), d.texture;
        if (d !== void 0)
          return d.texture;
        {
          const f = o.image;
          return l && f && f.height > 0 || u && f && r(f) ? (e === null && (e = new Bc(i)), d = l ? e.fromEquirectangular(o) : e.fromCubemap(o), d.texture.pmremVersion = o.pmremVersion, t.set(o, d), o.addEventListener("dispose", s), d.texture) : null;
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
function a0(i) {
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
      return r === null && Yr("THREE.WebGLRenderer: " + n + " extension not supported."), r;
    }
  };
}
function o0(i, t, e, n) {
  const r = {}, s = /* @__PURE__ */ new WeakMap();
  function a(d) {
    const p = d.target;
    p.index !== null && t.remove(p.index);
    for (const g in p.attributes)
      t.remove(p.attributes[g]);
    p.removeEventListener("dispose", a), delete r[p.id];
    const f = s.get(p);
    f && (t.remove(f), s.delete(p)), n.releaseStatesOfGeometry(p), p.isInstancedBufferGeometry === !0 && delete p._maxInstanceCount, e.memory.geometries--;
  }
  function o(d, p) {
    return r[p.id] === !0 || (p.addEventListener("dispose", a), r[p.id] = !0, e.memory.geometries++), p;
  }
  function c(d) {
    const p = d.attributes;
    for (const f in p)
      t.update(p[f], i.ARRAY_BUFFER);
  }
  function l(d) {
    const p = [], f = d.index, g = d.attributes.position;
    let M = 0;
    if (f !== null) {
      const T = f.array;
      M = f.version;
      for (let E = 0, b = T.length; E < b; E += 3) {
        const h = T[E + 0], v = T[E + 1], x = T[E + 2];
        p.push(h, v, v, x, x, h);
      }
    } else if (g !== void 0) {
      const T = g.array;
      M = g.version;
      for (let E = 0, b = T.length / 3 - 1; E < b; E += 3) {
        const h = E + 0, v = E + 1, x = E + 2;
        p.push(h, v, v, x, x, h);
      }
    } else
      return;
    const _ = new (Rl(p) ? Il : Dl)(p, 1);
    _.version = M;
    const m = s.get(d);
    m && t.remove(m), s.set(d, _);
  }
  function u(d) {
    const p = s.get(d);
    if (p) {
      const f = d.index;
      f !== null && p.version < f.version && l(d);
    } else
      l(d);
    return s.get(d);
  }
  return {
    get: o,
    update: c,
    getWireframeAttribute: u
  };
}
function c0(i, t, e) {
  let n;
  function r(p) {
    n = p;
  }
  let s, a;
  function o(p) {
    s = p.type, a = p.bytesPerElement;
  }
  function c(p, f) {
    i.drawElements(n, f, s, p * a), e.update(f, n, 1);
  }
  function l(p, f, g) {
    g !== 0 && (i.drawElementsInstanced(n, f, s, p * a, g), e.update(f, n, g));
  }
  function u(p, f, g) {
    if (g === 0) return;
    t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n, f, 0, s, p, 0, g);
    let _ = 0;
    for (let m = 0; m < g; m++)
      _ += f[m];
    e.update(_, n, 1);
  }
  function d(p, f, g, M) {
    if (g === 0) return;
    const _ = t.get("WEBGL_multi_draw");
    if (_ === null)
      for (let m = 0; m < p.length; m++)
        l(p[m] / a, f[m], M[m]);
    else {
      _.multiDrawElementsInstancedWEBGL(n, f, 0, s, p, 0, M, 0, g);
      let m = 0;
      for (let T = 0; T < g; T++)
        m += f[T] * M[T];
      e.update(m, n, 1);
    }
  }
  this.setMode = r, this.setIndex = o, this.render = c, this.renderInstances = l, this.renderMultiDraw = u, this.renderMultiDrawInstances = d;
}
function l0(i) {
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
function u0(i, t, e) {
  const n = /* @__PURE__ */ new WeakMap(), r = new ve();
  function s(a, o, c) {
    const l = a.morphTargetInfluences, u = o.morphAttributes.position || o.morphAttributes.normal || o.morphAttributes.color, d = u !== void 0 ? u.length : 0;
    let p = n.get(o);
    if (p === void 0 || p.count !== d) {
      let y = function() {
        x.dispose(), n.delete(o), o.removeEventListener("dispose", y);
      };
      p !== void 0 && p.texture.dispose();
      const f = o.morphAttributes.position !== void 0, g = o.morphAttributes.normal !== void 0, M = o.morphAttributes.color !== void 0, _ = o.morphAttributes.position || [], m = o.morphAttributes.normal || [], T = o.morphAttributes.color || [];
      let E = 0;
      f === !0 && (E = 1), g === !0 && (E = 2), M === !0 && (E = 3);
      let b = o.attributes.position.count * E, h = 1;
      b > t.maxTextureSize && (h = Math.ceil(b / t.maxTextureSize), b = t.maxTextureSize);
      const v = new Float32Array(b * h * 4 * d), x = new Cl(v, b, h, d);
      x.type = Sn, x.needsUpdate = !0;
      const A = E * 4;
      for (let S = 0; S < d; S++) {
        const R = _[S], P = m[S], B = T[S], L = b * h * 4 * S;
        for (let N = 0; N < R.count; N++) {
          const O = N * A;
          f === !0 && (r.fromBufferAttribute(R, N), v[L + O + 0] = r.x, v[L + O + 1] = r.y, v[L + O + 2] = r.z, v[L + O + 3] = 0), g === !0 && (r.fromBufferAttribute(P, N), v[L + O + 4] = r.x, v[L + O + 5] = r.y, v[L + O + 6] = r.z, v[L + O + 7] = 0), M === !0 && (r.fromBufferAttribute(B, N), v[L + O + 8] = r.x, v[L + O + 9] = r.y, v[L + O + 10] = r.z, v[L + O + 11] = B.itemSize === 4 ? r.w : 1);
        }
      }
      p = {
        count: d,
        texture: x,
        size: new qt(b, h)
      }, n.set(o, p), o.addEventListener("dispose", y);
    }
    if (a.isInstancedMesh === !0 && a.morphTexture !== null)
      c.getUniforms().setValue(i, "morphTexture", a.morphTexture, e);
    else {
      let f = 0;
      for (let M = 0; M < l.length; M++)
        f += l[M];
      const g = o.morphTargetsRelative ? 1 : 1 - f;
      c.getUniforms().setValue(i, "morphTargetBaseInfluence", g), c.getUniforms().setValue(i, "morphTargetInfluences", l);
    }
    c.getUniforms().setValue(i, "morphTargetsTexture", p.texture, e), c.getUniforms().setValue(i, "morphTargetsTextureSize", p.size);
  }
  return {
    update: s
  };
}
function h0(i, t, e, n) {
  let r = /* @__PURE__ */ new WeakMap();
  function s(c) {
    const l = n.render.frame, u = c.geometry, d = t.get(c, u);
    if (r.get(d) !== l && (t.update(d), r.set(d, l)), c.isInstancedMesh && (c.hasEventListener("dispose", o) === !1 && c.addEventListener("dispose", o), r.get(c) !== l && (e.update(c.instanceMatrix, i.ARRAY_BUFFER), c.instanceColor !== null && e.update(c.instanceColor, i.ARRAY_BUFFER), r.set(c, l))), c.isSkinnedMesh) {
      const p = c.skeleton;
      r.get(p) !== l && (p.update(), r.set(p, l));
    }
    return d;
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
const Wl = /* @__PURE__ */ new Ue(), Gc = /* @__PURE__ */ new zl(1, 1), Xl = /* @__PURE__ */ new Cl(), ql = /* @__PURE__ */ new yh(), Yl = /* @__PURE__ */ new Fl(), Vc = [], Wc = [], Xc = new Float32Array(16), qc = new Float32Array(9), Yc = new Float32Array(4);
function xr(i, t, e) {
  const n = i[0];
  if (n <= 0 || n > 0) return i;
  const r = t * e;
  let s = Vc[r];
  if (s === void 0 && (s = new Float32Array(r), Vc[r] = s), t !== 0) {
    n.toArray(s, 0);
    for (let a = 1, o = 0; a !== t; ++a)
      o += e, i[a].toArray(s, o);
  }
  return s;
}
function Se(i, t) {
  if (i.length !== t.length) return !1;
  for (let e = 0, n = i.length; e < n; e++)
    if (i[e] !== t[e]) return !1;
  return !0;
}
function Ee(i, t) {
  for (let e = 0, n = t.length; e < n; e++)
    i[e] = t[e];
}
function js(i, t) {
  let e = Wc[t];
  e === void 0 && (e = new Int32Array(t), Wc[t] = e);
  for (let n = 0; n !== t; ++n)
    e[n] = i.allocateTextureUnit();
  return e;
}
function f0(i, t) {
  const e = this.cache;
  e[0] !== t && (i.uniform1f(this.addr, t), e[0] = t);
}
function d0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y) && (i.uniform2f(this.addr, t.x, t.y), e[0] = t.x, e[1] = t.y);
  else {
    if (Se(e, t)) return;
    i.uniform2fv(this.addr, t), Ee(e, t);
  }
}
function p0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z) && (i.uniform3f(this.addr, t.x, t.y, t.z), e[0] = t.x, e[1] = t.y, e[2] = t.z);
  else if (t.r !== void 0)
    (e[0] !== t.r || e[1] !== t.g || e[2] !== t.b) && (i.uniform3f(this.addr, t.r, t.g, t.b), e[0] = t.r, e[1] = t.g, e[2] = t.b);
  else {
    if (Se(e, t)) return;
    i.uniform3fv(this.addr, t), Ee(e, t);
  }
}
function m0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z || e[3] !== t.w) && (i.uniform4f(this.addr, t.x, t.y, t.z, t.w), e[0] = t.x, e[1] = t.y, e[2] = t.z, e[3] = t.w);
  else {
    if (Se(e, t)) return;
    i.uniform4fv(this.addr, t), Ee(e, t);
  }
}
function g0(i, t) {
  const e = this.cache, n = t.elements;
  if (n === void 0) {
    if (Se(e, t)) return;
    i.uniformMatrix2fv(this.addr, !1, t), Ee(e, t);
  } else {
    if (Se(e, n)) return;
    Yc.set(n), i.uniformMatrix2fv(this.addr, !1, Yc), Ee(e, n);
  }
}
function _0(i, t) {
  const e = this.cache, n = t.elements;
  if (n === void 0) {
    if (Se(e, t)) return;
    i.uniformMatrix3fv(this.addr, !1, t), Ee(e, t);
  } else {
    if (Se(e, n)) return;
    qc.set(n), i.uniformMatrix3fv(this.addr, !1, qc), Ee(e, n);
  }
}
function v0(i, t) {
  const e = this.cache, n = t.elements;
  if (n === void 0) {
    if (Se(e, t)) return;
    i.uniformMatrix4fv(this.addr, !1, t), Ee(e, t);
  } else {
    if (Se(e, n)) return;
    Xc.set(n), i.uniformMatrix4fv(this.addr, !1, Xc), Ee(e, n);
  }
}
function x0(i, t) {
  const e = this.cache;
  e[0] !== t && (i.uniform1i(this.addr, t), e[0] = t);
}
function M0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y) && (i.uniform2i(this.addr, t.x, t.y), e[0] = t.x, e[1] = t.y);
  else {
    if (Se(e, t)) return;
    i.uniform2iv(this.addr, t), Ee(e, t);
  }
}
function y0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z) && (i.uniform3i(this.addr, t.x, t.y, t.z), e[0] = t.x, e[1] = t.y, e[2] = t.z);
  else {
    if (Se(e, t)) return;
    i.uniform3iv(this.addr, t), Ee(e, t);
  }
}
function S0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z || e[3] !== t.w) && (i.uniform4i(this.addr, t.x, t.y, t.z, t.w), e[0] = t.x, e[1] = t.y, e[2] = t.z, e[3] = t.w);
  else {
    if (Se(e, t)) return;
    i.uniform4iv(this.addr, t), Ee(e, t);
  }
}
function E0(i, t) {
  const e = this.cache;
  e[0] !== t && (i.uniform1ui(this.addr, t), e[0] = t);
}
function b0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y) && (i.uniform2ui(this.addr, t.x, t.y), e[0] = t.x, e[1] = t.y);
  else {
    if (Se(e, t)) return;
    i.uniform2uiv(this.addr, t), Ee(e, t);
  }
}
function T0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z) && (i.uniform3ui(this.addr, t.x, t.y, t.z), e[0] = t.x, e[1] = t.y, e[2] = t.z);
  else {
    if (Se(e, t)) return;
    i.uniform3uiv(this.addr, t), Ee(e, t);
  }
}
function A0(i, t) {
  const e = this.cache;
  if (t.x !== void 0)
    (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z || e[3] !== t.w) && (i.uniform4ui(this.addr, t.x, t.y, t.z, t.w), e[0] = t.x, e[1] = t.y, e[2] = t.z, e[3] = t.w);
  else {
    if (Se(e, t)) return;
    i.uniform4uiv(this.addr, t), Ee(e, t);
  }
}
function w0(i, t, e) {
  const n = this.cache, r = e.allocateTextureUnit();
  n[0] !== r && (i.uniform1i(this.addr, r), n[0] = r);
  let s;
  this.type === i.SAMPLER_2D_SHADOW ? (Gc.compareFunction = wl, s = Gc) : s = Wl, e.setTexture2D(t || s, r);
}
function R0(i, t, e) {
  const n = this.cache, r = e.allocateTextureUnit();
  n[0] !== r && (i.uniform1i(this.addr, r), n[0] = r), e.setTexture3D(t || ql, r);
}
function C0(i, t, e) {
  const n = this.cache, r = e.allocateTextureUnit();
  n[0] !== r && (i.uniform1i(this.addr, r), n[0] = r), e.setTextureCube(t || Yl, r);
}
function P0(i, t, e) {
  const n = this.cache, r = e.allocateTextureUnit();
  n[0] !== r && (i.uniform1i(this.addr, r), n[0] = r), e.setTexture2DArray(t || Xl, r);
}
function L0(i) {
  switch (i) {
    case 5126:
      return f0;
    case 35664:
      return d0;
    case 35665:
      return p0;
    case 35666:
      return m0;
    case 35674:
      return g0;
    case 35675:
      return _0;
    case 35676:
      return v0;
    case 5124:
    case 35670:
      return x0;
    case 35667:
    case 35671:
      return M0;
    case 35668:
    case 35672:
      return y0;
    case 35669:
    case 35673:
      return S0;
    case 5125:
      return E0;
    case 36294:
      return b0;
    case 36295:
      return T0;
    case 36296:
      return A0;
    case 35678:
    case 36198:
    case 36298:
    case 36306:
    case 35682:
      return w0;
    case 35679:
    case 36299:
    case 36307:
      return R0;
    case 35680:
    case 36300:
    case 36308:
    case 36293:
      return C0;
    case 36289:
    case 36303:
    case 36311:
    case 36292:
      return P0;
  }
}
function D0(i, t) {
  i.uniform1fv(this.addr, t);
}
function I0(i, t) {
  const e = xr(t, this.size, 2);
  i.uniform2fv(this.addr, e);
}
function U0(i, t) {
  const e = xr(t, this.size, 3);
  i.uniform3fv(this.addr, e);
}
function N0(i, t) {
  const e = xr(t, this.size, 4);
  i.uniform4fv(this.addr, e);
}
function F0(i, t) {
  const e = xr(t, this.size, 4);
  i.uniformMatrix2fv(this.addr, !1, e);
}
function O0(i, t) {
  const e = xr(t, this.size, 9);
  i.uniformMatrix3fv(this.addr, !1, e);
}
function B0(i, t) {
  const e = xr(t, this.size, 16);
  i.uniformMatrix4fv(this.addr, !1, e);
}
function z0(i, t) {
  i.uniform1iv(this.addr, t);
}
function k0(i, t) {
  i.uniform2iv(this.addr, t);
}
function H0(i, t) {
  i.uniform3iv(this.addr, t);
}
function G0(i, t) {
  i.uniform4iv(this.addr, t);
}
function V0(i, t) {
  i.uniform1uiv(this.addr, t);
}
function W0(i, t) {
  i.uniform2uiv(this.addr, t);
}
function X0(i, t) {
  i.uniform3uiv(this.addr, t);
}
function q0(i, t) {
  i.uniform4uiv(this.addr, t);
}
function Y0(i, t, e) {
  const n = this.cache, r = t.length, s = js(e, r);
  Se(n, s) || (i.uniform1iv(this.addr, s), Ee(n, s));
  for (let a = 0; a !== r; ++a)
    e.setTexture2D(t[a] || Wl, s[a]);
}
function $0(i, t, e) {
  const n = this.cache, r = t.length, s = js(e, r);
  Se(n, s) || (i.uniform1iv(this.addr, s), Ee(n, s));
  for (let a = 0; a !== r; ++a)
    e.setTexture3D(t[a] || ql, s[a]);
}
function K0(i, t, e) {
  const n = this.cache, r = t.length, s = js(e, r);
  Se(n, s) || (i.uniform1iv(this.addr, s), Ee(n, s));
  for (let a = 0; a !== r; ++a)
    e.setTextureCube(t[a] || Yl, s[a]);
}
function Z0(i, t, e) {
  const n = this.cache, r = t.length, s = js(e, r);
  Se(n, s) || (i.uniform1iv(this.addr, s), Ee(n, s));
  for (let a = 0; a !== r; ++a)
    e.setTexture2DArray(t[a] || Xl, s[a]);
}
function J0(i) {
  switch (i) {
    case 5126:
      return D0;
    case 35664:
      return I0;
    case 35665:
      return U0;
    case 35666:
      return N0;
    case 35674:
      return F0;
    case 35675:
      return O0;
    case 35676:
      return B0;
    case 5124:
    case 35670:
      return z0;
    case 35667:
    case 35671:
      return k0;
    case 35668:
    case 35672:
      return H0;
    case 35669:
    case 35673:
      return G0;
    case 5125:
      return V0;
    case 36294:
      return W0;
    case 36295:
      return X0;
    case 36296:
      return q0;
    case 35678:
    case 36198:
    case 36298:
    case 36306:
    case 35682:
      return Y0;
    case 35679:
    case 36299:
    case 36307:
      return $0;
    case 35680:
    case 36300:
    case 36308:
    case 36293:
      return K0;
    case 36289:
    case 36303:
    case 36311:
    case 36292:
      return Z0;
  }
}
class Q0 {
  constructor(t, e, n) {
    this.id = t, this.addr = n, this.cache = [], this.type = e.type, this.setValue = L0(e.type);
  }
}
class j0 {
  constructor(t, e, n) {
    this.id = t, this.addr = n, this.cache = [], this.type = e.type, this.size = e.size, this.setValue = J0(e.type);
  }
}
class tm {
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
const za = /(\w+)(\])?(\[|\.)?/g;
function $c(i, t) {
  i.seq.push(t), i.map[t.id] = t;
}
function em(i, t, e) {
  const n = i.name, r = n.length;
  for (za.lastIndex = 0; ; ) {
    const s = za.exec(n), a = za.lastIndex;
    let o = s[1];
    const c = s[2] === "]", l = s[3];
    if (c && (o = o | 0), l === void 0 || l === "[" && a + 2 === r) {
      $c(e, l === void 0 ? new Q0(o, i, t) : new j0(o, i, t));
      break;
    } else {
      let d = e.map[o];
      d === void 0 && (d = new tm(o), $c(e, d)), e = d;
    }
  }
}
class Os {
  constructor(t, e) {
    this.seq = [], this.map = {};
    const n = t.getProgramParameter(e, t.ACTIVE_UNIFORMS);
    for (let r = 0; r < n; ++r) {
      const s = t.getActiveUniform(e, r), a = t.getUniformLocation(e, s.name);
      em(s, a, this);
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
function Kc(i, t, e) {
  const n = i.createShader(t);
  return i.shaderSource(n, e), i.compileShader(n), n;
}
const nm = 37297;
let im = 0;
function rm(i, t) {
  const e = i.split(`
`), n = [], r = Math.max(t - 6, 0), s = Math.min(t + 6, e.length);
  for (let a = r; a < s; a++) {
    const o = a + 1;
    n.push(`${o === t ? ">" : " "} ${o}: ${e[a]}`);
  }
  return n.join(`
`);
}
const Zc = /* @__PURE__ */ new Kt();
function sm(i) {
  re._getMatrix(Zc, re.workingColorSpace, i);
  const t = `mat3( ${Zc.elements.map((e) => e.toFixed(4))} )`;
  switch (re.getTransfer(i)) {
    case Gs:
      return [t, "LinearTransferOETF"];
    case oe:
      return [t, "sRGBTransferOETF"];
    default:
      return console.warn("THREE.WebGLProgram: Unsupported color space: ", i), [t, "LinearTransferOETF"];
  }
}
function Jc(i, t, e) {
  const n = i.getShaderParameter(t, i.COMPILE_STATUS), s = (i.getShaderInfoLog(t) || "").trim();
  if (n && s === "") return "";
  const a = /ERROR: 0:(\d+)/.exec(s);
  if (a) {
    const o = parseInt(a[1]);
    return e.toUpperCase() + `

` + s + `

` + rm(i.getShaderSource(t), o);
  } else
    return s;
}
function am(i, t) {
  const e = sm(t);
  return [
    `vec4 ${i}( vec4 value ) {`,
    `	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,
    "}"
  ].join(`
`);
}
function om(i, t) {
  let e;
  switch (t) {
    case $u:
      e = "Linear";
      break;
    case Ku:
      e = "Reinhard";
      break;
    case Zu:
      e = "Cineon";
      break;
    case Ju:
      e = "ACESFilmic";
      break;
    case ju:
      e = "AgX";
      break;
    case th:
      e = "Neutral";
      break;
    case Qu:
      e = "Custom";
      break;
    default:
      console.warn("THREE.WebGLProgram: Unsupported toneMapping:", t), e = "Linear";
  }
  return "vec3 " + i + "( vec3 color ) { return " + e + "ToneMapping( color ); }";
}
const Ls = /* @__PURE__ */ new X();
function cm() {
  re.getLuminanceCoefficients(Ls);
  const i = Ls.x.toFixed(4), t = Ls.y.toFixed(4), e = Ls.z.toFixed(4);
  return [
    "float luminance( const in vec3 rgb ) {",
    `	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,
    "	return dot( weights, rgb );",
    "}"
  ].join(`
`);
}
function lm(i) {
  return [
    i.extensionClipCullDistance ? "#extension GL_ANGLE_clip_cull_distance : require" : "",
    i.extensionMultiDraw ? "#extension GL_ANGLE_multi_draw : require" : ""
  ].filter(Fr).join(`
`);
}
function um(i) {
  const t = [];
  for (const e in i) {
    const n = i[e];
    n !== !1 && t.push("#define " + e + " " + n);
  }
  return t.join(`
`);
}
function hm(i, t) {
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
function Fr(i) {
  return i !== "";
}
function Qc(i, t) {
  const e = t.numSpotLightShadows + t.numSpotLightMaps - t.numSpotLightShadowsWithMaps;
  return i.replace(/NUM_DIR_LIGHTS/g, t.numDirLights).replace(/NUM_SPOT_LIGHTS/g, t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g, t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g, e).replace(/NUM_RECT_AREA_LIGHTS/g, t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g, t.numPointLights).replace(/NUM_HEMI_LIGHTS/g, t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g, t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g, t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g, t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g, t.numPointLightShadows);
}
function jc(i, t) {
  return i.replace(/NUM_CLIPPING_PLANES/g, t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g, t.numClippingPlanes - t.numClipIntersection);
}
const fm = /^[ \t]*#include +<([\w\d./]+)>/gm;
function Do(i) {
  return i.replace(fm, pm);
}
const dm = /* @__PURE__ */ new Map();
function pm(i, t) {
  let e = Jt[t];
  if (e === void 0) {
    const n = dm.get(t);
    if (n !== void 0)
      e = Jt[n], console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.', t, n);
    else
      throw new Error("Can not resolve #include <" + t + ">");
  }
  return Do(e);
}
const mm = /#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;
function tl(i) {
  return i.replace(mm, gm);
}
function gm(i, t, e, n) {
  let r = "";
  for (let s = parseInt(t); s < parseInt(e); s++)
    r += n.replace(/\[\s*i\s*\]/g, "[ " + s + " ]").replace(/UNROLLED_LOOP_INDEX/g, s);
  return r;
}
function el(i) {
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
function _m(i) {
  let t = "SHADOWMAP_TYPE_BASIC";
  return i.shadowMapType === _l ? t = "SHADOWMAP_TYPE_PCF" : i.shadowMapType === wu ? t = "SHADOWMAP_TYPE_PCF_SOFT" : i.shadowMapType === Nn && (t = "SHADOWMAP_TYPE_VSM"), t;
}
function vm(i) {
  let t = "ENVMAP_TYPE_CUBE";
  if (i.envMap)
    switch (i.envMapMode) {
      case lr:
      case ur:
        t = "ENVMAP_TYPE_CUBE";
        break;
      case Ks:
        t = "ENVMAP_TYPE_CUBE_UV";
        break;
    }
  return t;
}
function xm(i) {
  let t = "ENVMAP_MODE_REFLECTION";
  if (i.envMap)
    switch (i.envMapMode) {
      case ur:
        t = "ENVMAP_MODE_REFRACTION";
        break;
    }
  return t;
}
function Mm(i) {
  let t = "ENVMAP_BLENDING_NONE";
  if (i.envMap)
    switch (i.combine) {
      case vl:
        t = "ENVMAP_BLENDING_MULTIPLY";
        break;
      case qu:
        t = "ENVMAP_BLENDING_MIX";
        break;
      case Yu:
        t = "ENVMAP_BLENDING_ADD";
        break;
    }
  return t;
}
function ym(i) {
  const t = i.envMapCubeUVHeight;
  if (t === null) return null;
  const e = Math.log2(t) - 2, n = 1 / t;
  return { texelWidth: 1 / (3 * Math.max(Math.pow(2, e), 7 * 16)), texelHeight: n, maxMip: e };
}
function Sm(i, t, e, n) {
  const r = i.getContext(), s = e.defines;
  let a = e.vertexShader, o = e.fragmentShader;
  const c = _m(e), l = vm(e), u = xm(e), d = Mm(e), p = ym(e), f = lm(e), g = um(s), M = r.createProgram();
  let _, m, T = e.glslVersion ? "#version " + e.glslVersion + `
` : "";
  e.isRawShaderMaterial ? (_ = [
    "#define SHADER_TYPE " + e.shaderType,
    "#define SHADER_NAME " + e.shaderName,
    g
  ].filter(Fr).join(`
`), _.length > 0 && (_ += `
`), m = [
    "#define SHADER_TYPE " + e.shaderType,
    "#define SHADER_NAME " + e.shaderName,
    g
  ].filter(Fr).join(`
`), m.length > 0 && (m += `
`)) : (_ = [
    el(e),
    "#define SHADER_TYPE " + e.shaderType,
    "#define SHADER_NAME " + e.shaderName,
    g,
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
  ].filter(Fr).join(`
`), m = [
    el(e),
    "#define SHADER_TYPE " + e.shaderType,
    "#define SHADER_NAME " + e.shaderName,
    g,
    e.useFog && e.fog ? "#define USE_FOG" : "",
    e.useFog && e.fogExp2 ? "#define FOG_EXP2" : "",
    e.alphaToCoverage ? "#define ALPHA_TO_COVERAGE" : "",
    e.map ? "#define USE_MAP" : "",
    e.matcap ? "#define USE_MATCAP" : "",
    e.envMap ? "#define USE_ENVMAP" : "",
    e.envMap ? "#define " + l : "",
    e.envMap ? "#define " + u : "",
    e.envMap ? "#define " + d : "",
    p ? "#define CUBEUV_TEXEL_WIDTH " + p.texelWidth : "",
    p ? "#define CUBEUV_TEXEL_HEIGHT " + p.texelHeight : "",
    p ? "#define CUBEUV_MAX_MIP " + p.maxMip + ".0" : "",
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
    e.toneMapping !== oi ? Jt.tonemapping_pars_fragment : "",
    // this code is required here because it is used by the toneMapping() function defined below
    e.toneMapping !== oi ? om("toneMapping", e.toneMapping) : "",
    e.dithering ? "#define DITHERING" : "",
    e.opaque ? "#define OPAQUE" : "",
    Jt.colorspace_pars_fragment,
    // this code is required here because it is used by the various encoding/decoding function defined below
    am("linearToOutputTexel", e.outputColorSpace),
    cm(),
    e.useDepthPacking ? "#define DEPTH_PACKING " + e.depthPacking : "",
    `
`
  ].filter(Fr).join(`
`)), a = Do(a), a = Qc(a, e), a = jc(a, e), o = Do(o), o = Qc(o, e), o = jc(o, e), a = tl(a), o = tl(o), e.isRawShaderMaterial !== !0 && (T = `#version 300 es
`, _ = [
    f,
    "#define attribute in",
    "#define varying out",
    "#define texture2D texture"
  ].join(`
`) + `
` + _, m = [
    "#define varying in",
    e.glslVersion === fc ? "" : "layout(location = 0) out highp vec4 pc_fragColor;",
    e.glslVersion === fc ? "" : "#define gl_FragColor pc_fragColor",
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
  const E = T + _ + a, b = T + m + o, h = Kc(r, r.VERTEX_SHADER, E), v = Kc(r, r.FRAGMENT_SHADER, b);
  r.attachShader(M, h), r.attachShader(M, v), e.index0AttributeName !== void 0 ? r.bindAttribLocation(M, 0, e.index0AttributeName) : e.morphTargets === !0 && r.bindAttribLocation(M, 0, "position"), r.linkProgram(M);
  function x(R) {
    if (i.debug.checkShaderErrors) {
      const P = r.getProgramInfoLog(M) || "", B = r.getShaderInfoLog(h) || "", L = r.getShaderInfoLog(v) || "", N = P.trim(), O = B.trim(), Y = L.trim();
      let D = !0, k = !0;
      if (r.getProgramParameter(M, r.LINK_STATUS) === !1)
        if (D = !1, typeof i.debug.onShaderError == "function")
          i.debug.onShaderError(r, M, h, v);
        else {
          const F = Jc(r, h, "vertex"), z = Jc(r, v, "fragment");
          console.error(
            "THREE.WebGLProgram: Shader Error " + r.getError() + " - VALIDATE_STATUS " + r.getProgramParameter(M, r.VALIDATE_STATUS) + `

Material Name: ` + R.name + `
Material Type: ` + R.type + `

Program Info Log: ` + N + `
` + F + `
` + z
          );
        }
      else N !== "" ? console.warn("THREE.WebGLProgram: Program Info Log:", N) : (O === "" || Y === "") && (k = !1);
      k && (R.diagnostics = {
        runnable: D,
        programLog: N,
        vertexShader: {
          log: O,
          prefix: _
        },
        fragmentShader: {
          log: Y,
          prefix: m
        }
      });
    }
    r.deleteShader(h), r.deleteShader(v), A = new Os(r, M), y = hm(r, M);
  }
  let A;
  this.getUniforms = function() {
    return A === void 0 && x(this), A;
  };
  let y;
  this.getAttributes = function() {
    return y === void 0 && x(this), y;
  };
  let S = e.rendererExtensionParallelShaderCompile === !1;
  return this.isReady = function() {
    return S === !1 && (S = r.getProgramParameter(M, nm)), S;
  }, this.destroy = function() {
    n.releaseStatesOfProgram(this), r.deleteProgram(M), this.program = void 0;
  }, this.type = e.shaderType, this.name = e.shaderName, this.id = im++, this.cacheKey = t, this.usedTimes = 1, this.program = M, this.vertexShader = h, this.fragmentShader = v, this;
}
let Em = 0;
class bm {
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
    return n === void 0 && (n = new Tm(t), e.set(t, n)), n;
  }
}
class Tm {
  constructor(t) {
    this.id = Em++, this.code = t, this.usedTimes = 0;
  }
}
function Am(i, t, e, n, r, s, a) {
  const o = new Pl(), c = new bm(), l = /* @__PURE__ */ new Set(), u = [], d = r.logarithmicDepthBuffer, p = r.vertexTextures;
  let f = r.precision;
  const g = {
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
  function M(y) {
    return l.add(y), y === 0 ? "uv" : `uv${y}`;
  }
  function _(y, S, R, P, B) {
    const L = P.fog, N = B.geometry, O = y.isMeshStandardMaterial ? P.environment : null, Y = (y.isMeshStandardMaterial ? e : t).get(y.envMap || O), D = Y && Y.mapping === Ks ? Y.image.height : null, k = g[y.type];
    y.precision !== null && (f = r.getMaxPrecision(y.precision), f !== y.precision && console.warn("THREE.WebGLProgram.getParameters:", y.precision, "not supported, using", f, "instead."));
    const F = N.morphAttributes.position || N.morphAttributes.normal || N.morphAttributes.color, z = F !== void 0 ? F.length : 0;
    let W = 0;
    N.morphAttributes.position !== void 0 && (W = 1), N.morphAttributes.normal !== void 0 && (W = 2), N.morphAttributes.color !== void 0 && (W = 3);
    let ot, Et, At, J;
    if (k) {
      const Yt = xn[k];
      ot = Yt.vertexShader, Et = Yt.fragmentShader;
    } else
      ot = y.vertexShader, Et = y.fragmentShader, c.update(y), At = c.getVertexShaderID(y), J = c.getFragmentShaderID(y);
    const nt = i.getRenderTarget(), ft = i.state.buffers.depth.getReversed(), Ft = B.isInstancedMesh === !0, tt = B.isBatchedMesh === !0, j = !!y.map, bt = !!y.matcap, U = !!Y, St = !!y.aoMap, it = !!y.lightMap, _t = !!y.bumpMap, gt = !!y.normalMap, Vt = !!y.displacementMap, Rt = !!y.emissiveMap, Bt = !!y.metalnessMap, ne = !!y.roughnessMap, te = y.anisotropy > 0, I = y.clearcoat > 0, w = y.dispersion > 0, $ = y.iridescence > 0, rt = y.sheen > 0, at = y.transmission > 0, q = te && !!y.anisotropyMap, ct = I && !!y.clearcoatMap, st = I && !!y.clearcoatNormalMap, lt = I && !!y.clearcoatRoughnessMap, Dt = $ && !!y.iridescenceMap, ut = $ && !!y.iridescenceThicknessMap, Mt = rt && !!y.sheenColorMap, Ut = rt && !!y.sheenRoughnessMap, Ct = !!y.specularMap, Tt = !!y.specularColorMap, $t = !!y.specularIntensityMap, G = at && !!y.transmissionMap, pt = at && !!y.thicknessMap, dt = !!y.gradientMap, yt = !!y.alphaMap, ht = y.alphaTest > 0, et = !!y.alphaHash, wt = !!y.extensions;
    let Ht = oi;
    y.toneMapped && (nt === null || nt.isXRRenderTarget === !0) && (Ht = i.toneMapping);
    const ee = {
      shaderID: k,
      shaderType: y.type,
      shaderName: y.name,
      vertexShader: ot,
      fragmentShader: Et,
      defines: y.defines,
      customVertexShaderID: At,
      customFragmentShaderID: J,
      isRawShaderMaterial: y.isRawShaderMaterial === !0,
      glslVersion: y.glslVersion,
      precision: f,
      batching: tt,
      batchingColor: tt && B._colorsTexture !== null,
      instancing: Ft,
      instancingColor: Ft && B.instanceColor !== null,
      instancingMorph: Ft && B.morphTexture !== null,
      supportsVertexTextures: p,
      outputColorSpace: nt === null ? i.outputColorSpace : nt.isXRRenderTarget === !0 ? nt.texture.colorSpace : hr,
      alphaToCoverage: !!y.alphaToCoverage,
      map: j,
      matcap: bt,
      envMap: U,
      envMapMode: U && Y.mapping,
      envMapCubeUVHeight: D,
      aoMap: St,
      lightMap: it,
      bumpMap: _t,
      normalMap: gt,
      displacementMap: p && Vt,
      emissiveMap: Rt,
      normalMapObjectSpace: gt && y.normalMapType === sh,
      normalMapTangentSpace: gt && y.normalMapType === rh,
      metalnessMap: Bt,
      roughnessMap: ne,
      anisotropy: te,
      anisotropyMap: q,
      clearcoat: I,
      clearcoatMap: ct,
      clearcoatNormalMap: st,
      clearcoatRoughnessMap: lt,
      dispersion: w,
      iridescence: $,
      iridescenceMap: Dt,
      iridescenceThicknessMap: ut,
      sheen: rt,
      sheenColorMap: Mt,
      sheenRoughnessMap: Ut,
      specularMap: Ct,
      specularColorMap: Tt,
      specularIntensityMap: $t,
      transmission: at,
      transmissionMap: G,
      thicknessMap: pt,
      gradientMap: dt,
      opaque: y.transparent === !1 && y.blending === ar && y.alphaToCoverage === !1,
      alphaMap: yt,
      alphaTest: ht,
      alphaHash: et,
      combine: y.combine,
      //
      mapUv: j && M(y.map.channel),
      aoMapUv: St && M(y.aoMap.channel),
      lightMapUv: it && M(y.lightMap.channel),
      bumpMapUv: _t && M(y.bumpMap.channel),
      normalMapUv: gt && M(y.normalMap.channel),
      displacementMapUv: Vt && M(y.displacementMap.channel),
      emissiveMapUv: Rt && M(y.emissiveMap.channel),
      metalnessMapUv: Bt && M(y.metalnessMap.channel),
      roughnessMapUv: ne && M(y.roughnessMap.channel),
      anisotropyMapUv: q && M(y.anisotropyMap.channel),
      clearcoatMapUv: ct && M(y.clearcoatMap.channel),
      clearcoatNormalMapUv: st && M(y.clearcoatNormalMap.channel),
      clearcoatRoughnessMapUv: lt && M(y.clearcoatRoughnessMap.channel),
      iridescenceMapUv: Dt && M(y.iridescenceMap.channel),
      iridescenceThicknessMapUv: ut && M(y.iridescenceThicknessMap.channel),
      sheenColorMapUv: Mt && M(y.sheenColorMap.channel),
      sheenRoughnessMapUv: Ut && M(y.sheenRoughnessMap.channel),
      specularMapUv: Ct && M(y.specularMap.channel),
      specularColorMapUv: Tt && M(y.specularColorMap.channel),
      specularIntensityMapUv: $t && M(y.specularIntensityMap.channel),
      transmissionMapUv: G && M(y.transmissionMap.channel),
      thicknessMapUv: pt && M(y.thicknessMap.channel),
      alphaMapUv: yt && M(y.alphaMap.channel),
      //
      vertexTangents: !!N.attributes.tangent && (gt || te),
      vertexColors: y.vertexColors,
      vertexAlphas: y.vertexColors === !0 && !!N.attributes.color && N.attributes.color.itemSize === 4,
      pointsUvs: B.isPoints === !0 && !!N.attributes.uv && (j || yt),
      fog: !!L,
      useFog: y.fog === !0,
      fogExp2: !!L && L.isFogExp2,
      flatShading: y.flatShading === !0 && y.wireframe === !1,
      sizeAttenuation: y.sizeAttenuation === !0,
      logarithmicDepthBuffer: d,
      reversedDepthBuffer: ft,
      skinning: B.isSkinnedMesh === !0,
      morphTargets: N.morphAttributes.position !== void 0,
      morphNormals: N.morphAttributes.normal !== void 0,
      morphColors: N.morphAttributes.color !== void 0,
      morphTargetsCount: z,
      morphTextureStride: W,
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
      dithering: y.dithering,
      shadowMapEnabled: i.shadowMap.enabled && R.length > 0,
      shadowMapType: i.shadowMap.type,
      toneMapping: Ht,
      decodeVideoTexture: j && y.map.isVideoTexture === !0 && re.getTransfer(y.map.colorSpace) === oe,
      decodeVideoTextureEmissive: Rt && y.emissiveMap.isVideoTexture === !0 && re.getTransfer(y.emissiveMap.colorSpace) === oe,
      premultipliedAlpha: y.premultipliedAlpha,
      doubleSided: y.side === On,
      flipSided: y.side === Ve,
      useDepthPacking: y.depthPacking >= 0,
      depthPacking: y.depthPacking || 0,
      index0AttributeName: y.index0AttributeName,
      extensionClipCullDistance: wt && y.extensions.clipCullDistance === !0 && n.has("WEBGL_clip_cull_distance"),
      extensionMultiDraw: (wt && y.extensions.multiDraw === !0 || tt) && n.has("WEBGL_multi_draw"),
      rendererExtensionParallelShaderCompile: n.has("KHR_parallel_shader_compile"),
      customProgramCacheKey: y.customProgramCacheKey()
    };
    return ee.vertexUv1s = l.has(1), ee.vertexUv2s = l.has(2), ee.vertexUv3s = l.has(3), l.clear(), ee;
  }
  function m(y) {
    const S = [];
    if (y.shaderID ? S.push(y.shaderID) : (S.push(y.customVertexShaderID), S.push(y.customFragmentShaderID)), y.defines !== void 0)
      for (const R in y.defines)
        S.push(R), S.push(y.defines[R]);
    return y.isRawShaderMaterial === !1 && (T(S, y), E(S, y), S.push(i.outputColorSpace)), S.push(y.customProgramCacheKey), S.join();
  }
  function T(y, S) {
    y.push(S.precision), y.push(S.outputColorSpace), y.push(S.envMapMode), y.push(S.envMapCubeUVHeight), y.push(S.mapUv), y.push(S.alphaMapUv), y.push(S.lightMapUv), y.push(S.aoMapUv), y.push(S.bumpMapUv), y.push(S.normalMapUv), y.push(S.displacementMapUv), y.push(S.emissiveMapUv), y.push(S.metalnessMapUv), y.push(S.roughnessMapUv), y.push(S.anisotropyMapUv), y.push(S.clearcoatMapUv), y.push(S.clearcoatNormalMapUv), y.push(S.clearcoatRoughnessMapUv), y.push(S.iridescenceMapUv), y.push(S.iridescenceThicknessMapUv), y.push(S.sheenColorMapUv), y.push(S.sheenRoughnessMapUv), y.push(S.specularMapUv), y.push(S.specularColorMapUv), y.push(S.specularIntensityMapUv), y.push(S.transmissionMapUv), y.push(S.thicknessMapUv), y.push(S.combine), y.push(S.fogExp2), y.push(S.sizeAttenuation), y.push(S.morphTargetsCount), y.push(S.morphAttributeCount), y.push(S.numDirLights), y.push(S.numPointLights), y.push(S.numSpotLights), y.push(S.numSpotLightMaps), y.push(S.numHemiLights), y.push(S.numRectAreaLights), y.push(S.numDirLightShadows), y.push(S.numPointLightShadows), y.push(S.numSpotLightShadows), y.push(S.numSpotLightShadowsWithMaps), y.push(S.numLightProbes), y.push(S.shadowMapType), y.push(S.toneMapping), y.push(S.numClippingPlanes), y.push(S.numClipIntersection), y.push(S.depthPacking);
  }
  function E(y, S) {
    o.disableAll(), S.supportsVertexTextures && o.enable(0), S.instancing && o.enable(1), S.instancingColor && o.enable(2), S.instancingMorph && o.enable(3), S.matcap && o.enable(4), S.envMap && o.enable(5), S.normalMapObjectSpace && o.enable(6), S.normalMapTangentSpace && o.enable(7), S.clearcoat && o.enable(8), S.iridescence && o.enable(9), S.alphaTest && o.enable(10), S.vertexColors && o.enable(11), S.vertexAlphas && o.enable(12), S.vertexUv1s && o.enable(13), S.vertexUv2s && o.enable(14), S.vertexUv3s && o.enable(15), S.vertexTangents && o.enable(16), S.anisotropy && o.enable(17), S.alphaHash && o.enable(18), S.batching && o.enable(19), S.dispersion && o.enable(20), S.batchingColor && o.enable(21), S.gradientMap && o.enable(22), y.push(o.mask), o.disableAll(), S.fog && o.enable(0), S.useFog && o.enable(1), S.flatShading && o.enable(2), S.logarithmicDepthBuffer && o.enable(3), S.reversedDepthBuffer && o.enable(4), S.skinning && o.enable(5), S.morphTargets && o.enable(6), S.morphNormals && o.enable(7), S.morphColors && o.enable(8), S.premultipliedAlpha && o.enable(9), S.shadowMapEnabled && o.enable(10), S.doubleSided && o.enable(11), S.flipSided && o.enable(12), S.useDepthPacking && o.enable(13), S.dithering && o.enable(14), S.transmission && o.enable(15), S.sheen && o.enable(16), S.opaque && o.enable(17), S.pointsUvs && o.enable(18), S.decodeVideoTexture && o.enable(19), S.decodeVideoTextureEmissive && o.enable(20), S.alphaToCoverage && o.enable(21), y.push(o.mask);
  }
  function b(y) {
    const S = g[y.type];
    let R;
    if (S) {
      const P = xn[S];
      R = Nh.clone(P.uniforms);
    } else
      R = y.uniforms;
    return R;
  }
  function h(y, S) {
    let R;
    for (let P = 0, B = u.length; P < B; P++) {
      const L = u[P];
      if (L.cacheKey === S) {
        R = L, ++R.usedTimes;
        break;
      }
    }
    return R === void 0 && (R = new Sm(i, S, y, s), u.push(R)), R;
  }
  function v(y) {
    if (--y.usedTimes === 0) {
      const S = u.indexOf(y);
      u[S] = u[u.length - 1], u.pop(), y.destroy();
    }
  }
  function x(y) {
    c.remove(y);
  }
  function A() {
    c.dispose();
  }
  return {
    getParameters: _,
    getProgramCacheKey: m,
    getUniforms: b,
    acquireProgram: h,
    releaseProgram: v,
    releaseShaderCache: x,
    // Exposed for resource monitoring & error feedback via renderer.info:
    programs: u,
    dispose: A
  };
}
function wm() {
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
function Rm(i, t) {
  return i.groupOrder !== t.groupOrder ? i.groupOrder - t.groupOrder : i.renderOrder !== t.renderOrder ? i.renderOrder - t.renderOrder : i.material.id !== t.material.id ? i.material.id - t.material.id : i.z !== t.z ? i.z - t.z : i.id - t.id;
}
function nl(i, t) {
  return i.groupOrder !== t.groupOrder ? i.groupOrder - t.groupOrder : i.renderOrder !== t.renderOrder ? i.renderOrder - t.renderOrder : i.z !== t.z ? t.z - i.z : i.id - t.id;
}
function il() {
  const i = [];
  let t = 0;
  const e = [], n = [], r = [];
  function s() {
    t = 0, e.length = 0, n.length = 0, r.length = 0;
  }
  function a(d, p, f, g, M, _) {
    let m = i[t];
    return m === void 0 ? (m = {
      id: d.id,
      object: d,
      geometry: p,
      material: f,
      groupOrder: g,
      renderOrder: d.renderOrder,
      z: M,
      group: _
    }, i[t] = m) : (m.id = d.id, m.object = d, m.geometry = p, m.material = f, m.groupOrder = g, m.renderOrder = d.renderOrder, m.z = M, m.group = _), t++, m;
  }
  function o(d, p, f, g, M, _) {
    const m = a(d, p, f, g, M, _);
    f.transmission > 0 ? n.push(m) : f.transparent === !0 ? r.push(m) : e.push(m);
  }
  function c(d, p, f, g, M, _) {
    const m = a(d, p, f, g, M, _);
    f.transmission > 0 ? n.unshift(m) : f.transparent === !0 ? r.unshift(m) : e.unshift(m);
  }
  function l(d, p) {
    e.length > 1 && e.sort(d || Rm), n.length > 1 && n.sort(p || nl), r.length > 1 && r.sort(p || nl);
  }
  function u() {
    for (let d = t, p = i.length; d < p; d++) {
      const f = i[d];
      if (f.id === null) break;
      f.id = null, f.object = null, f.geometry = null, f.material = null, f.group = null;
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
function Cm() {
  let i = /* @__PURE__ */ new WeakMap();
  function t(n, r) {
    const s = i.get(n);
    let a;
    return s === void 0 ? (a = new il(), i.set(n, [a])) : r >= s.length ? (a = new il(), s.push(a)) : a = s[r], a;
  }
  function e() {
    i = /* @__PURE__ */ new WeakMap();
  }
  return {
    get: t,
    dispose: e
  };
}
function Pm() {
  const i = {};
  return {
    get: function(t) {
      if (i[t.id] !== void 0)
        return i[t.id];
      let e;
      switch (t.type) {
        case "DirectionalLight":
          e = {
            direction: new X(),
            color: new jt()
          };
          break;
        case "SpotLight":
          e = {
            position: new X(),
            direction: new X(),
            color: new jt(),
            distance: 0,
            coneCos: 0,
            penumbraCos: 0,
            decay: 0
          };
          break;
        case "PointLight":
          e = {
            position: new X(),
            color: new jt(),
            distance: 0,
            decay: 0
          };
          break;
        case "HemisphereLight":
          e = {
            direction: new X(),
            skyColor: new jt(),
            groundColor: new jt()
          };
          break;
        case "RectAreaLight":
          e = {
            color: new jt(),
            position: new X(),
            halfWidth: new X(),
            halfHeight: new X()
          };
          break;
      }
      return i[t.id] = e, e;
    }
  };
}
function Lm() {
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
let Dm = 0;
function Im(i, t) {
  return (t.castShadow ? 2 : 0) - (i.castShadow ? 2 : 0) + (t.map ? 1 : 0) - (i.map ? 1 : 0);
}
function Um(i) {
  const t = new Pm(), e = Lm(), n = {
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
  for (let l = 0; l < 9; l++) n.probe.push(new X());
  const r = new X(), s = new me(), a = new me();
  function o(l) {
    let u = 0, d = 0, p = 0;
    for (let y = 0; y < 9; y++) n.probe[y].set(0, 0, 0);
    let f = 0, g = 0, M = 0, _ = 0, m = 0, T = 0, E = 0, b = 0, h = 0, v = 0, x = 0;
    l.sort(Im);
    for (let y = 0, S = l.length; y < S; y++) {
      const R = l[y], P = R.color, B = R.intensity, L = R.distance, N = R.shadow && R.shadow.map ? R.shadow.map.texture : null;
      if (R.isAmbientLight)
        u += P.r * B, d += P.g * B, p += P.b * B;
      else if (R.isLightProbe) {
        for (let O = 0; O < 9; O++)
          n.probe[O].addScaledVector(R.sh.coefficients[O], B);
        x++;
      } else if (R.isDirectionalLight) {
        const O = t.get(R);
        if (O.color.copy(R.color).multiplyScalar(R.intensity), R.castShadow) {
          const Y = R.shadow, D = e.get(R);
          D.shadowIntensity = Y.intensity, D.shadowBias = Y.bias, D.shadowNormalBias = Y.normalBias, D.shadowRadius = Y.radius, D.shadowMapSize = Y.mapSize, n.directionalShadow[f] = D, n.directionalShadowMap[f] = N, n.directionalShadowMatrix[f] = R.shadow.matrix, T++;
        }
        n.directional[f] = O, f++;
      } else if (R.isSpotLight) {
        const O = t.get(R);
        O.position.setFromMatrixPosition(R.matrixWorld), O.color.copy(P).multiplyScalar(B), O.distance = L, O.coneCos = Math.cos(R.angle), O.penumbraCos = Math.cos(R.angle * (1 - R.penumbra)), O.decay = R.decay, n.spot[M] = O;
        const Y = R.shadow;
        if (R.map && (n.spotLightMap[h] = R.map, h++, Y.updateMatrices(R), R.castShadow && v++), n.spotLightMatrix[M] = Y.matrix, R.castShadow) {
          const D = e.get(R);
          D.shadowIntensity = Y.intensity, D.shadowBias = Y.bias, D.shadowNormalBias = Y.normalBias, D.shadowRadius = Y.radius, D.shadowMapSize = Y.mapSize, n.spotShadow[M] = D, n.spotShadowMap[M] = N, b++;
        }
        M++;
      } else if (R.isRectAreaLight) {
        const O = t.get(R);
        O.color.copy(P).multiplyScalar(B), O.halfWidth.set(R.width * 0.5, 0, 0), O.halfHeight.set(0, R.height * 0.5, 0), n.rectArea[_] = O, _++;
      } else if (R.isPointLight) {
        const O = t.get(R);
        if (O.color.copy(R.color).multiplyScalar(R.intensity), O.distance = R.distance, O.decay = R.decay, R.castShadow) {
          const Y = R.shadow, D = e.get(R);
          D.shadowIntensity = Y.intensity, D.shadowBias = Y.bias, D.shadowNormalBias = Y.normalBias, D.shadowRadius = Y.radius, D.shadowMapSize = Y.mapSize, D.shadowCameraNear = Y.camera.near, D.shadowCameraFar = Y.camera.far, n.pointShadow[g] = D, n.pointShadowMap[g] = N, n.pointShadowMatrix[g] = R.shadow.matrix, E++;
        }
        n.point[g] = O, g++;
      } else if (R.isHemisphereLight) {
        const O = t.get(R);
        O.skyColor.copy(R.color).multiplyScalar(B), O.groundColor.copy(R.groundColor).multiplyScalar(B), n.hemi[m] = O, m++;
      }
    }
    _ > 0 && (i.has("OES_texture_float_linear") === !0 ? (n.rectAreaLTC1 = Pt.LTC_FLOAT_1, n.rectAreaLTC2 = Pt.LTC_FLOAT_2) : (n.rectAreaLTC1 = Pt.LTC_HALF_1, n.rectAreaLTC2 = Pt.LTC_HALF_2)), n.ambient[0] = u, n.ambient[1] = d, n.ambient[2] = p;
    const A = n.hash;
    (A.directionalLength !== f || A.pointLength !== g || A.spotLength !== M || A.rectAreaLength !== _ || A.hemiLength !== m || A.numDirectionalShadows !== T || A.numPointShadows !== E || A.numSpotShadows !== b || A.numSpotMaps !== h || A.numLightProbes !== x) && (n.directional.length = f, n.spot.length = M, n.rectArea.length = _, n.point.length = g, n.hemi.length = m, n.directionalShadow.length = T, n.directionalShadowMap.length = T, n.pointShadow.length = E, n.pointShadowMap.length = E, n.spotShadow.length = b, n.spotShadowMap.length = b, n.directionalShadowMatrix.length = T, n.pointShadowMatrix.length = E, n.spotLightMatrix.length = b + h - v, n.spotLightMap.length = h, n.numSpotLightShadowsWithMaps = v, n.numLightProbes = x, A.directionalLength = f, A.pointLength = g, A.spotLength = M, A.rectAreaLength = _, A.hemiLength = m, A.numDirectionalShadows = T, A.numPointShadows = E, A.numSpotShadows = b, A.numSpotMaps = h, A.numLightProbes = x, n.version = Dm++);
  }
  function c(l, u) {
    let d = 0, p = 0, f = 0, g = 0, M = 0;
    const _ = u.matrixWorldInverse;
    for (let m = 0, T = l.length; m < T; m++) {
      const E = l[m];
      if (E.isDirectionalLight) {
        const b = n.directional[d];
        b.direction.setFromMatrixPosition(E.matrixWorld), r.setFromMatrixPosition(E.target.matrixWorld), b.direction.sub(r), b.direction.transformDirection(_), d++;
      } else if (E.isSpotLight) {
        const b = n.spot[f];
        b.position.setFromMatrixPosition(E.matrixWorld), b.position.applyMatrix4(_), b.direction.setFromMatrixPosition(E.matrixWorld), r.setFromMatrixPosition(E.target.matrixWorld), b.direction.sub(r), b.direction.transformDirection(_), f++;
      } else if (E.isRectAreaLight) {
        const b = n.rectArea[g];
        b.position.setFromMatrixPosition(E.matrixWorld), b.position.applyMatrix4(_), a.identity(), s.copy(E.matrixWorld), s.premultiply(_), a.extractRotation(s), b.halfWidth.set(E.width * 0.5, 0, 0), b.halfHeight.set(0, E.height * 0.5, 0), b.halfWidth.applyMatrix4(a), b.halfHeight.applyMatrix4(a), g++;
      } else if (E.isPointLight) {
        const b = n.point[p];
        b.position.setFromMatrixPosition(E.matrixWorld), b.position.applyMatrix4(_), p++;
      } else if (E.isHemisphereLight) {
        const b = n.hemi[M];
        b.direction.setFromMatrixPosition(E.matrixWorld), b.direction.transformDirection(_), M++;
      }
    }
  }
  return {
    setup: o,
    setupView: c,
    state: n
  };
}
function rl(i) {
  const t = new Um(i), e = [], n = [];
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
function Nm(i) {
  let t = /* @__PURE__ */ new WeakMap();
  function e(r, s = 0) {
    const a = t.get(r);
    let o;
    return a === void 0 ? (o = new rl(i), t.set(r, [o])) : s >= a.length ? (o = new rl(i), a.push(o)) : o = a[s], o;
  }
  function n() {
    t = /* @__PURE__ */ new WeakMap();
  }
  return {
    get: e,
    dispose: n
  };
}
const Fm = `void main() {
	gl_Position = vec4( position, 1.0 );
}`, Om = `uniform sampler2D shadow_pass;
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
function Bm(i, t, e) {
  let n = new Ol();
  const r = new qt(), s = new qt(), a = new ve(), o = new uf({ depthPacking: ih }), c = new hf(), l = {}, u = e.maxTextureSize, d = { [ci]: Ve, [Ve]: ci, [On]: On }, p = new rn({
    defines: {
      VSM_SAMPLES: 8
    },
    uniforms: {
      shadow_pass: { value: null },
      resolution: { value: new qt() },
      radius: { value: 4 }
    },
    vertexShader: Fm,
    fragmentShader: Om
  }), f = p.clone();
  f.defines.HORIZONTAL_PASS = 1;
  const g = new sn();
  g.setAttribute(
    "position",
    new nn(
      new Float32Array([-1, -1, 0.5, 3, -1, 0.5, -1, 3, 0.5]),
      3
    )
  );
  const M = new Me(g, p), _ = this;
  this.enabled = !1, this.autoUpdate = !0, this.needsUpdate = !1, this.type = _l;
  let m = this.type;
  this.render = function(v, x, A) {
    if (_.enabled === !1 || _.autoUpdate === !1 && _.needsUpdate === !1 || v.length === 0) return;
    const y = i.getRenderTarget(), S = i.getActiveCubeFace(), R = i.getActiveMipmapLevel(), P = i.state;
    P.setBlending(ai), P.buffers.depth.getReversed() === !0 ? P.buffers.color.setClear(0, 0, 0, 0) : P.buffers.color.setClear(1, 1, 1, 1), P.buffers.depth.setTest(!0), P.setScissorTest(!1);
    const B = m !== Nn && this.type === Nn, L = m === Nn && this.type !== Nn;
    for (let N = 0, O = v.length; N < O; N++) {
      const Y = v[N], D = Y.shadow;
      if (D === void 0) {
        console.warn("THREE.WebGLShadowMap:", Y, "has no shadow.");
        continue;
      }
      if (D.autoUpdate === !1 && D.needsUpdate === !1) continue;
      r.copy(D.mapSize);
      const k = D.getFrameExtents();
      if (r.multiply(k), s.copy(D.mapSize), (r.x > u || r.y > u) && (r.x > u && (s.x = Math.floor(u / k.x), r.x = s.x * k.x, D.mapSize.x = s.x), r.y > u && (s.y = Math.floor(u / k.y), r.y = s.y * k.y, D.mapSize.y = s.y)), D.map === null || B === !0 || L === !0) {
        const z = this.type !== Nn ? { minFilter: Ke, magFilter: Ke } : {};
        D.map !== null && D.map.dispose(), D.map = new Pi(r.x, r.y, z), D.map.texture.name = Y.name + ".shadowMap", D.camera.updateProjectionMatrix();
      }
      i.setRenderTarget(D.map), i.clear();
      const F = D.getViewportCount();
      for (let z = 0; z < F; z++) {
        const W = D.getViewport(z);
        a.set(
          s.x * W.x,
          s.y * W.y,
          s.x * W.z,
          s.y * W.w
        ), P.viewport(a), D.updateMatrices(Y, z), n = D.getFrustum(), b(x, A, D.camera, Y, this.type);
      }
      D.isPointLightShadow !== !0 && this.type === Nn && T(D, A), D.needsUpdate = !1;
    }
    m = this.type, _.needsUpdate = !1, i.setRenderTarget(y, S, R);
  };
  function T(v, x) {
    const A = t.update(M);
    p.defines.VSM_SAMPLES !== v.blurSamples && (p.defines.VSM_SAMPLES = v.blurSamples, f.defines.VSM_SAMPLES = v.blurSamples, p.needsUpdate = !0, f.needsUpdate = !0), v.mapPass === null && (v.mapPass = new Pi(r.x, r.y)), p.uniforms.shadow_pass.value = v.map.texture, p.uniforms.resolution.value = v.mapSize, p.uniforms.radius.value = v.radius, i.setRenderTarget(v.mapPass), i.clear(), i.renderBufferDirect(x, null, A, p, M, null), f.uniforms.shadow_pass.value = v.mapPass.texture, f.uniforms.resolution.value = v.mapSize, f.uniforms.radius.value = v.radius, i.setRenderTarget(v.map), i.clear(), i.renderBufferDirect(x, null, A, f, M, null);
  }
  function E(v, x, A, y) {
    let S = null;
    const R = A.isPointLight === !0 ? v.customDistanceMaterial : v.customDepthMaterial;
    if (R !== void 0)
      S = R;
    else if (S = A.isPointLight === !0 ? c : o, i.localClippingEnabled && x.clipShadows === !0 && Array.isArray(x.clippingPlanes) && x.clippingPlanes.length !== 0 || x.displacementMap && x.displacementScale !== 0 || x.alphaMap && x.alphaTest > 0 || x.map && x.alphaTest > 0 || x.alphaToCoverage === !0) {
      const P = S.uuid, B = x.uuid;
      let L = l[P];
      L === void 0 && (L = {}, l[P] = L);
      let N = L[B];
      N === void 0 && (N = S.clone(), L[B] = N, x.addEventListener("dispose", h)), S = N;
    }
    if (S.visible = x.visible, S.wireframe = x.wireframe, y === Nn ? S.side = x.shadowSide !== null ? x.shadowSide : x.side : S.side = x.shadowSide !== null ? x.shadowSide : d[x.side], S.alphaMap = x.alphaMap, S.alphaTest = x.alphaToCoverage === !0 ? 0.5 : x.alphaTest, S.map = x.map, S.clipShadows = x.clipShadows, S.clippingPlanes = x.clippingPlanes, S.clipIntersection = x.clipIntersection, S.displacementMap = x.displacementMap, S.displacementScale = x.displacementScale, S.displacementBias = x.displacementBias, S.wireframeLinewidth = x.wireframeLinewidth, S.linewidth = x.linewidth, A.isPointLight === !0 && S.isMeshDistanceMaterial === !0) {
      const P = i.properties.get(S);
      P.light = A;
    }
    return S;
  }
  function b(v, x, A, y, S) {
    if (v.visible === !1) return;
    if (v.layers.test(x.layers) && (v.isMesh || v.isLine || v.isPoints) && (v.castShadow || v.receiveShadow && S === Nn) && (!v.frustumCulled || n.intersectsObject(v))) {
      v.modelViewMatrix.multiplyMatrices(A.matrixWorldInverse, v.matrixWorld);
      const B = t.update(v), L = v.material;
      if (Array.isArray(L)) {
        const N = B.groups;
        for (let O = 0, Y = N.length; O < Y; O++) {
          const D = N[O], k = L[D.materialIndex];
          if (k && k.visible) {
            const F = E(v, k, y, S);
            v.onBeforeShadow(i, v, x, A, B, F, D), i.renderBufferDirect(A, null, B, F, v, D), v.onAfterShadow(i, v, x, A, B, F, D);
          }
        }
      } else if (L.visible) {
        const N = E(v, L, y, S);
        v.onBeforeShadow(i, v, x, A, B, N, null), i.renderBufferDirect(A, null, B, N, v, null), v.onAfterShadow(i, v, x, A, B, N, null);
      }
    }
    const P = v.children;
    for (let B = 0, L = P.length; B < L; B++)
      b(P[B], x, A, y, S);
  }
  function h(v) {
    v.target.removeEventListener("dispose", h);
    for (const A in l) {
      const y = l[A], S = v.target.uuid;
      S in y && (y[S].dispose(), delete y[S]);
    }
  }
}
const zm = {
  [qa]: Ya,
  [$a]: Ja,
  [Ka]: Qa,
  [cr]: Za,
  [Ya]: qa,
  [Ja]: $a,
  [Qa]: Ka,
  [Za]: cr
};
function km(i, t) {
  function e() {
    let G = !1;
    const pt = new ve();
    let dt = null;
    const yt = new ve(0, 0, 0, 0);
    return {
      setMask: function(ht) {
        dt !== ht && !G && (i.colorMask(ht, ht, ht, ht), dt = ht);
      },
      setLocked: function(ht) {
        G = ht;
      },
      setClear: function(ht, et, wt, Ht, ee) {
        ee === !0 && (ht *= Ht, et *= Ht, wt *= Ht), pt.set(ht, et, wt, Ht), yt.equals(pt) === !1 && (i.clearColor(ht, et, wt, Ht), yt.copy(pt));
      },
      reset: function() {
        G = !1, dt = null, yt.set(-1, 0, 0, 0);
      }
    };
  }
  function n() {
    let G = !1, pt = !1, dt = null, yt = null, ht = null;
    return {
      setReversed: function(et) {
        if (pt !== et) {
          const wt = t.get("EXT_clip_control");
          et ? wt.clipControlEXT(wt.LOWER_LEFT_EXT, wt.ZERO_TO_ONE_EXT) : wt.clipControlEXT(wt.LOWER_LEFT_EXT, wt.NEGATIVE_ONE_TO_ONE_EXT), pt = et;
          const Ht = ht;
          ht = null, this.setClear(Ht);
        }
      },
      getReversed: function() {
        return pt;
      },
      setTest: function(et) {
        et ? nt(i.DEPTH_TEST) : ft(i.DEPTH_TEST);
      },
      setMask: function(et) {
        dt !== et && !G && (i.depthMask(et), dt = et);
      },
      setFunc: function(et) {
        if (pt && (et = zm[et]), yt !== et) {
          switch (et) {
            case qa:
              i.depthFunc(i.NEVER);
              break;
            case Ya:
              i.depthFunc(i.ALWAYS);
              break;
            case $a:
              i.depthFunc(i.LESS);
              break;
            case cr:
              i.depthFunc(i.LEQUAL);
              break;
            case Ka:
              i.depthFunc(i.EQUAL);
              break;
            case Za:
              i.depthFunc(i.GEQUAL);
              break;
            case Ja:
              i.depthFunc(i.GREATER);
              break;
            case Qa:
              i.depthFunc(i.NOTEQUAL);
              break;
            default:
              i.depthFunc(i.LEQUAL);
          }
          yt = et;
        }
      },
      setLocked: function(et) {
        G = et;
      },
      setClear: function(et) {
        ht !== et && (pt && (et = 1 - et), i.clearDepth(et), ht = et);
      },
      reset: function() {
        G = !1, dt = null, yt = null, ht = null, pt = !1;
      }
    };
  }
  function r() {
    let G = !1, pt = null, dt = null, yt = null, ht = null, et = null, wt = null, Ht = null, ee = null;
    return {
      setTest: function(Yt) {
        G || (Yt ? nt(i.STENCIL_TEST) : ft(i.STENCIL_TEST));
      },
      setMask: function(Yt) {
        pt !== Yt && !G && (i.stencilMask(Yt), pt = Yt);
      },
      setFunc: function(Yt, be, he) {
        (dt !== Yt || yt !== be || ht !== he) && (i.stencilFunc(Yt, be, he), dt = Yt, yt = be, ht = he);
      },
      setOp: function(Yt, be, he) {
        (et !== Yt || wt !== be || Ht !== he) && (i.stencilOp(Yt, be, he), et = Yt, wt = be, Ht = he);
      },
      setLocked: function(Yt) {
        G = Yt;
      },
      setClear: function(Yt) {
        ee !== Yt && (i.clearStencil(Yt), ee = Yt);
      },
      reset: function() {
        G = !1, pt = null, dt = null, yt = null, ht = null, et = null, wt = null, Ht = null, ee = null;
      }
    };
  }
  const s = new e(), a = new n(), o = new r(), c = /* @__PURE__ */ new WeakMap(), l = /* @__PURE__ */ new WeakMap();
  let u = {}, d = {}, p = /* @__PURE__ */ new WeakMap(), f = [], g = null, M = !1, _ = null, m = null, T = null, E = null, b = null, h = null, v = null, x = new jt(0, 0, 0), A = 0, y = !1, S = null, R = null, P = null, B = null, L = null;
  const N = i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS);
  let O = !1, Y = 0;
  const D = i.getParameter(i.VERSION);
  D.indexOf("WebGL") !== -1 ? (Y = parseFloat(/^WebGL (\d)/.exec(D)[1]), O = Y >= 1) : D.indexOf("OpenGL ES") !== -1 && (Y = parseFloat(/^OpenGL ES (\d)/.exec(D)[1]), O = Y >= 2);
  let k = null, F = {};
  const z = i.getParameter(i.SCISSOR_BOX), W = i.getParameter(i.VIEWPORT), ot = new ve().fromArray(z), Et = new ve().fromArray(W);
  function At(G, pt, dt, yt) {
    const ht = new Uint8Array(4), et = i.createTexture();
    i.bindTexture(G, et), i.texParameteri(G, i.TEXTURE_MIN_FILTER, i.NEAREST), i.texParameteri(G, i.TEXTURE_MAG_FILTER, i.NEAREST);
    for (let wt = 0; wt < dt; wt++)
      G === i.TEXTURE_3D || G === i.TEXTURE_2D_ARRAY ? i.texImage3D(pt, 0, i.RGBA, 1, 1, yt, 0, i.RGBA, i.UNSIGNED_BYTE, ht) : i.texImage2D(pt + wt, 0, i.RGBA, 1, 1, 0, i.RGBA, i.UNSIGNED_BYTE, ht);
    return et;
  }
  const J = {};
  J[i.TEXTURE_2D] = At(i.TEXTURE_2D, i.TEXTURE_2D, 1), J[i.TEXTURE_CUBE_MAP] = At(i.TEXTURE_CUBE_MAP, i.TEXTURE_CUBE_MAP_POSITIVE_X, 6), J[i.TEXTURE_2D_ARRAY] = At(i.TEXTURE_2D_ARRAY, i.TEXTURE_2D_ARRAY, 1, 1), J[i.TEXTURE_3D] = At(i.TEXTURE_3D, i.TEXTURE_3D, 1, 1), s.setClear(0, 0, 0, 1), a.setClear(1), o.setClear(0), nt(i.DEPTH_TEST), a.setFunc(cr), _t(!1), gt(ac), nt(i.CULL_FACE), St(ai);
  function nt(G) {
    u[G] !== !0 && (i.enable(G), u[G] = !0);
  }
  function ft(G) {
    u[G] !== !1 && (i.disable(G), u[G] = !1);
  }
  function Ft(G, pt) {
    return d[G] !== pt ? (i.bindFramebuffer(G, pt), d[G] = pt, G === i.DRAW_FRAMEBUFFER && (d[i.FRAMEBUFFER] = pt), G === i.FRAMEBUFFER && (d[i.DRAW_FRAMEBUFFER] = pt), !0) : !1;
  }
  function tt(G, pt) {
    let dt = f, yt = !1;
    if (G) {
      dt = p.get(pt), dt === void 0 && (dt = [], p.set(pt, dt));
      const ht = G.textures;
      if (dt.length !== ht.length || dt[0] !== i.COLOR_ATTACHMENT0) {
        for (let et = 0, wt = ht.length; et < wt; et++)
          dt[et] = i.COLOR_ATTACHMENT0 + et;
        dt.length = ht.length, yt = !0;
      }
    } else
      dt[0] !== i.BACK && (dt[0] = i.BACK, yt = !0);
    yt && i.drawBuffers(dt);
  }
  function j(G) {
    return g !== G ? (i.useProgram(G), g = G, !0) : !1;
  }
  const bt = {
    [bi]: i.FUNC_ADD,
    [Cu]: i.FUNC_SUBTRACT,
    [Pu]: i.FUNC_REVERSE_SUBTRACT
  };
  bt[Lu] = i.MIN, bt[Du] = i.MAX;
  const U = {
    [Iu]: i.ZERO,
    [Uu]: i.ONE,
    [Nu]: i.SRC_COLOR,
    [Wa]: i.SRC_ALPHA,
    [Hu]: i.SRC_ALPHA_SATURATE,
    [zu]: i.DST_COLOR,
    [Ou]: i.DST_ALPHA,
    [Fu]: i.ONE_MINUS_SRC_COLOR,
    [Xa]: i.ONE_MINUS_SRC_ALPHA,
    [ku]: i.ONE_MINUS_DST_COLOR,
    [Bu]: i.ONE_MINUS_DST_ALPHA,
    [Gu]: i.CONSTANT_COLOR,
    [Vu]: i.ONE_MINUS_CONSTANT_COLOR,
    [Wu]: i.CONSTANT_ALPHA,
    [Xu]: i.ONE_MINUS_CONSTANT_ALPHA
  };
  function St(G, pt, dt, yt, ht, et, wt, Ht, ee, Yt) {
    if (G === ai) {
      M === !0 && (ft(i.BLEND), M = !1);
      return;
    }
    if (M === !1 && (nt(i.BLEND), M = !0), G !== Ru) {
      if (G !== _ || Yt !== y) {
        if ((m !== bi || b !== bi) && (i.blendEquation(i.FUNC_ADD), m = bi, b = bi), Yt)
          switch (G) {
            case ar:
              i.blendFuncSeparate(i.ONE, i.ONE_MINUS_SRC_ALPHA, i.ONE, i.ONE_MINUS_SRC_ALPHA);
              break;
            case oc:
              i.blendFunc(i.ONE, i.ONE);
              break;
            case cc:
              i.blendFuncSeparate(i.ZERO, i.ONE_MINUS_SRC_COLOR, i.ZERO, i.ONE);
              break;
            case lc:
              i.blendFuncSeparate(i.DST_COLOR, i.ONE_MINUS_SRC_ALPHA, i.ZERO, i.ONE);
              break;
            default:
              console.error("THREE.WebGLState: Invalid blending: ", G);
              break;
          }
        else
          switch (G) {
            case ar:
              i.blendFuncSeparate(i.SRC_ALPHA, i.ONE_MINUS_SRC_ALPHA, i.ONE, i.ONE_MINUS_SRC_ALPHA);
              break;
            case oc:
              i.blendFuncSeparate(i.SRC_ALPHA, i.ONE, i.ONE, i.ONE);
              break;
            case cc:
              console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");
              break;
            case lc:
              console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");
              break;
            default:
              console.error("THREE.WebGLState: Invalid blending: ", G);
              break;
          }
        T = null, E = null, h = null, v = null, x.set(0, 0, 0), A = 0, _ = G, y = Yt;
      }
      return;
    }
    ht = ht || pt, et = et || dt, wt = wt || yt, (pt !== m || ht !== b) && (i.blendEquationSeparate(bt[pt], bt[ht]), m = pt, b = ht), (dt !== T || yt !== E || et !== h || wt !== v) && (i.blendFuncSeparate(U[dt], U[yt], U[et], U[wt]), T = dt, E = yt, h = et, v = wt), (Ht.equals(x) === !1 || ee !== A) && (i.blendColor(Ht.r, Ht.g, Ht.b, ee), x.copy(Ht), A = ee), _ = G, y = !1;
  }
  function it(G, pt) {
    G.side === On ? ft(i.CULL_FACE) : nt(i.CULL_FACE);
    let dt = G.side === Ve;
    pt && (dt = !dt), _t(dt), G.blending === ar && G.transparent === !1 ? St(ai) : St(G.blending, G.blendEquation, G.blendSrc, G.blendDst, G.blendEquationAlpha, G.blendSrcAlpha, G.blendDstAlpha, G.blendColor, G.blendAlpha, G.premultipliedAlpha), a.setFunc(G.depthFunc), a.setTest(G.depthTest), a.setMask(G.depthWrite), s.setMask(G.colorWrite);
    const yt = G.stencilWrite;
    o.setTest(yt), yt && (o.setMask(G.stencilWriteMask), o.setFunc(G.stencilFunc, G.stencilRef, G.stencilFuncMask), o.setOp(G.stencilFail, G.stencilZFail, G.stencilZPass)), Rt(G.polygonOffset, G.polygonOffsetFactor, G.polygonOffsetUnits), G.alphaToCoverage === !0 ? nt(i.SAMPLE_ALPHA_TO_COVERAGE) : ft(i.SAMPLE_ALPHA_TO_COVERAGE);
  }
  function _t(G) {
    S !== G && (G ? i.frontFace(i.CW) : i.frontFace(i.CCW), S = G);
  }
  function gt(G) {
    G !== Tu ? (nt(i.CULL_FACE), G !== R && (G === ac ? i.cullFace(i.BACK) : G === Au ? i.cullFace(i.FRONT) : i.cullFace(i.FRONT_AND_BACK))) : ft(i.CULL_FACE), R = G;
  }
  function Vt(G) {
    G !== P && (O && i.lineWidth(G), P = G);
  }
  function Rt(G, pt, dt) {
    G ? (nt(i.POLYGON_OFFSET_FILL), (B !== pt || L !== dt) && (i.polygonOffset(pt, dt), B = pt, L = dt)) : ft(i.POLYGON_OFFSET_FILL);
  }
  function Bt(G) {
    G ? nt(i.SCISSOR_TEST) : ft(i.SCISSOR_TEST);
  }
  function ne(G) {
    G === void 0 && (G = i.TEXTURE0 + N - 1), k !== G && (i.activeTexture(G), k = G);
  }
  function te(G, pt, dt) {
    dt === void 0 && (k === null ? dt = i.TEXTURE0 + N - 1 : dt = k);
    let yt = F[dt];
    yt === void 0 && (yt = { type: void 0, texture: void 0 }, F[dt] = yt), (yt.type !== G || yt.texture !== pt) && (k !== dt && (i.activeTexture(dt), k = dt), i.bindTexture(G, pt || J[G]), yt.type = G, yt.texture = pt);
  }
  function I() {
    const G = F[k];
    G !== void 0 && G.type !== void 0 && (i.bindTexture(G.type, null), G.type = void 0, G.texture = void 0);
  }
  function w() {
    try {
      i.compressedTexImage2D(...arguments);
    } catch (G) {
      console.error("THREE.WebGLState:", G);
    }
  }
  function $() {
    try {
      i.compressedTexImage3D(...arguments);
    } catch (G) {
      console.error("THREE.WebGLState:", G);
    }
  }
  function rt() {
    try {
      i.texSubImage2D(...arguments);
    } catch (G) {
      console.error("THREE.WebGLState:", G);
    }
  }
  function at() {
    try {
      i.texSubImage3D(...arguments);
    } catch (G) {
      console.error("THREE.WebGLState:", G);
    }
  }
  function q() {
    try {
      i.compressedTexSubImage2D(...arguments);
    } catch (G) {
      console.error("THREE.WebGLState:", G);
    }
  }
  function ct() {
    try {
      i.compressedTexSubImage3D(...arguments);
    } catch (G) {
      console.error("THREE.WebGLState:", G);
    }
  }
  function st() {
    try {
      i.texStorage2D(...arguments);
    } catch (G) {
      console.error("THREE.WebGLState:", G);
    }
  }
  function lt() {
    try {
      i.texStorage3D(...arguments);
    } catch (G) {
      console.error("THREE.WebGLState:", G);
    }
  }
  function Dt() {
    try {
      i.texImage2D(...arguments);
    } catch (G) {
      console.error("THREE.WebGLState:", G);
    }
  }
  function ut() {
    try {
      i.texImage3D(...arguments);
    } catch (G) {
      console.error("THREE.WebGLState:", G);
    }
  }
  function Mt(G) {
    ot.equals(G) === !1 && (i.scissor(G.x, G.y, G.z, G.w), ot.copy(G));
  }
  function Ut(G) {
    Et.equals(G) === !1 && (i.viewport(G.x, G.y, G.z, G.w), Et.copy(G));
  }
  function Ct(G, pt) {
    let dt = l.get(pt);
    dt === void 0 && (dt = /* @__PURE__ */ new WeakMap(), l.set(pt, dt));
    let yt = dt.get(G);
    yt === void 0 && (yt = i.getUniformBlockIndex(pt, G.name), dt.set(G, yt));
  }
  function Tt(G, pt) {
    const yt = l.get(pt).get(G);
    c.get(pt) !== yt && (i.uniformBlockBinding(pt, yt, G.__bindingPointIndex), c.set(pt, yt));
  }
  function $t() {
    i.disable(i.BLEND), i.disable(i.CULL_FACE), i.disable(i.DEPTH_TEST), i.disable(i.POLYGON_OFFSET_FILL), i.disable(i.SCISSOR_TEST), i.disable(i.STENCIL_TEST), i.disable(i.SAMPLE_ALPHA_TO_COVERAGE), i.blendEquation(i.FUNC_ADD), i.blendFunc(i.ONE, i.ZERO), i.blendFuncSeparate(i.ONE, i.ZERO, i.ONE, i.ZERO), i.blendColor(0, 0, 0, 0), i.colorMask(!0, !0, !0, !0), i.clearColor(0, 0, 0, 0), i.depthMask(!0), i.depthFunc(i.LESS), a.setReversed(!1), i.clearDepth(1), i.stencilMask(4294967295), i.stencilFunc(i.ALWAYS, 0, 4294967295), i.stencilOp(i.KEEP, i.KEEP, i.KEEP), i.clearStencil(0), i.cullFace(i.BACK), i.frontFace(i.CCW), i.polygonOffset(0, 0), i.activeTexture(i.TEXTURE0), i.bindFramebuffer(i.FRAMEBUFFER, null), i.bindFramebuffer(i.DRAW_FRAMEBUFFER, null), i.bindFramebuffer(i.READ_FRAMEBUFFER, null), i.useProgram(null), i.lineWidth(1), i.scissor(0, 0, i.canvas.width, i.canvas.height), i.viewport(0, 0, i.canvas.width, i.canvas.height), u = {}, k = null, F = {}, d = {}, p = /* @__PURE__ */ new WeakMap(), f = [], g = null, M = !1, _ = null, m = null, T = null, E = null, b = null, h = null, v = null, x = new jt(0, 0, 0), A = 0, y = !1, S = null, R = null, P = null, B = null, L = null, ot.set(0, 0, i.canvas.width, i.canvas.height), Et.set(0, 0, i.canvas.width, i.canvas.height), s.reset(), a.reset(), o.reset();
  }
  return {
    buffers: {
      color: s,
      depth: a,
      stencil: o
    },
    enable: nt,
    disable: ft,
    bindFramebuffer: Ft,
    drawBuffers: tt,
    useProgram: j,
    setBlending: St,
    setMaterial: it,
    setFlipSided: _t,
    setCullFace: gt,
    setLineWidth: Vt,
    setPolygonOffset: Rt,
    setScissorTest: Bt,
    activeTexture: ne,
    bindTexture: te,
    unbindTexture: I,
    compressedTexImage2D: w,
    compressedTexImage3D: $,
    texImage2D: Dt,
    texImage3D: ut,
    updateUBOMapping: Ct,
    uniformBlockBinding: Tt,
    texStorage2D: st,
    texStorage3D: lt,
    texSubImage2D: rt,
    texSubImage3D: at,
    compressedTexSubImage2D: q,
    compressedTexSubImage3D: ct,
    scissor: Mt,
    viewport: Ut,
    reset: $t
  };
}
function Hm(i, t, e, n, r, s, a) {
  const o = t.has("WEBGL_multisampled_render_to_texture") ? t.get("WEBGL_multisampled_render_to_texture") : null, c = typeof navigator > "u" ? !1 : /OculusBrowser/g.test(navigator.userAgent), l = new qt(), u = /* @__PURE__ */ new WeakMap();
  let d;
  const p = /* @__PURE__ */ new WeakMap();
  let f = !1;
  try {
    f = typeof OffscreenCanvas < "u" && new OffscreenCanvas(1, 1).getContext("2d") !== null;
  } catch {
  }
  function g(I, w) {
    return f ? (
      // eslint-disable-next-line compat/compat
      new OffscreenCanvas(I, w)
    ) : Ws("canvas");
  }
  function M(I, w, $) {
    let rt = 1;
    const at = te(I);
    if ((at.width > $ || at.height > $) && (rt = $ / Math.max(at.width, at.height)), rt < 1)
      if (typeof HTMLImageElement < "u" && I instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && I instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && I instanceof ImageBitmap || typeof VideoFrame < "u" && I instanceof VideoFrame) {
        const q = Math.floor(rt * at.width), ct = Math.floor(rt * at.height);
        d === void 0 && (d = g(q, ct));
        const st = w ? g(q, ct) : d;
        return st.width = q, st.height = ct, st.getContext("2d").drawImage(I, 0, 0, q, ct), console.warn("THREE.WebGLRenderer: Texture has been resized from (" + at.width + "x" + at.height + ") to (" + q + "x" + ct + ")."), st;
      } else
        return "data" in I && console.warn("THREE.WebGLRenderer: Image in DataTexture is too big (" + at.width + "x" + at.height + ")."), I;
    return I;
  }
  function _(I) {
    return I.generateMipmaps;
  }
  function m(I) {
    i.generateMipmap(I);
  }
  function T(I) {
    return I.isWebGLCubeRenderTarget ? i.TEXTURE_CUBE_MAP : I.isWebGL3DRenderTarget ? i.TEXTURE_3D : I.isWebGLArrayRenderTarget || I.isCompressedArrayTexture ? i.TEXTURE_2D_ARRAY : i.TEXTURE_2D;
  }
  function E(I, w, $, rt, at = !1) {
    if (I !== null) {
      if (i[I] !== void 0) return i[I];
      console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '" + I + "'");
    }
    let q = w;
    if (w === i.RED && ($ === i.FLOAT && (q = i.R32F), $ === i.HALF_FLOAT && (q = i.R16F), $ === i.UNSIGNED_BYTE && (q = i.R8)), w === i.RED_INTEGER && ($ === i.UNSIGNED_BYTE && (q = i.R8UI), $ === i.UNSIGNED_SHORT && (q = i.R16UI), $ === i.UNSIGNED_INT && (q = i.R32UI), $ === i.BYTE && (q = i.R8I), $ === i.SHORT && (q = i.R16I), $ === i.INT && (q = i.R32I)), w === i.RG && ($ === i.FLOAT && (q = i.RG32F), $ === i.HALF_FLOAT && (q = i.RG16F), $ === i.UNSIGNED_BYTE && (q = i.RG8)), w === i.RG_INTEGER && ($ === i.UNSIGNED_BYTE && (q = i.RG8UI), $ === i.UNSIGNED_SHORT && (q = i.RG16UI), $ === i.UNSIGNED_INT && (q = i.RG32UI), $ === i.BYTE && (q = i.RG8I), $ === i.SHORT && (q = i.RG16I), $ === i.INT && (q = i.RG32I)), w === i.RGB_INTEGER && ($ === i.UNSIGNED_BYTE && (q = i.RGB8UI), $ === i.UNSIGNED_SHORT && (q = i.RGB16UI), $ === i.UNSIGNED_INT && (q = i.RGB32UI), $ === i.BYTE && (q = i.RGB8I), $ === i.SHORT && (q = i.RGB16I), $ === i.INT && (q = i.RGB32I)), w === i.RGBA_INTEGER && ($ === i.UNSIGNED_BYTE && (q = i.RGBA8UI), $ === i.UNSIGNED_SHORT && (q = i.RGBA16UI), $ === i.UNSIGNED_INT && (q = i.RGBA32UI), $ === i.BYTE && (q = i.RGBA8I), $ === i.SHORT && (q = i.RGBA16I), $ === i.INT && (q = i.RGBA32I)), w === i.RGB && ($ === i.UNSIGNED_INT_5_9_9_9_REV && (q = i.RGB9_E5), $ === i.UNSIGNED_INT_10F_11F_11F_REV && (q = i.R11F_G11F_B10F)), w === i.RGBA) {
      const ct = at ? Gs : re.getTransfer(rt);
      $ === i.FLOAT && (q = i.RGBA32F), $ === i.HALF_FLOAT && (q = i.RGBA16F), $ === i.UNSIGNED_BYTE && (q = ct === oe ? i.SRGB8_ALPHA8 : i.RGBA8), $ === i.UNSIGNED_SHORT_4_4_4_4 && (q = i.RGBA4), $ === i.UNSIGNED_SHORT_5_5_5_1 && (q = i.RGB5_A1);
    }
    return (q === i.R16F || q === i.R32F || q === i.RG16F || q === i.RG32F || q === i.RGBA16F || q === i.RGBA32F) && t.get("EXT_color_buffer_float"), q;
  }
  function b(I, w) {
    let $;
    return I ? w === null || w === Ci || w === Wr ? $ = i.DEPTH24_STENCIL8 : w === Sn ? $ = i.DEPTH32F_STENCIL8 : w === Vr && ($ = i.DEPTH24_STENCIL8, console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")) : w === null || w === Ci || w === Wr ? $ = i.DEPTH_COMPONENT24 : w === Sn ? $ = i.DEPTH_COMPONENT32F : w === Vr && ($ = i.DEPTH_COMPONENT16), $;
  }
  function h(I, w) {
    return _(I) === !0 || I.isFramebufferTexture && I.minFilter !== Ke && I.minFilter !== yn ? Math.log2(Math.max(w.width, w.height)) + 1 : I.mipmaps !== void 0 && I.mipmaps.length > 0 ? I.mipmaps.length : I.isCompressedTexture && Array.isArray(I.image) ? w.mipmaps.length : 1;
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
    const $ = I.source, rt = p.get($);
    if (rt) {
      const at = rt[w.__cacheKey];
      at.usedTimes--, at.usedTimes === 0 && y(I), Object.keys(rt).length === 0 && p.delete($);
    }
    n.remove(I);
  }
  function y(I) {
    const w = n.get(I);
    i.deleteTexture(w.__webglTexture);
    const $ = I.source, rt = p.get($);
    delete rt[w.__cacheKey], a.memory.textures--;
  }
  function S(I) {
    const w = n.get(I);
    if (I.depthTexture && (I.depthTexture.dispose(), n.remove(I.depthTexture)), I.isWebGLCubeRenderTarget)
      for (let rt = 0; rt < 6; rt++) {
        if (Array.isArray(w.__webglFramebuffer[rt]))
          for (let at = 0; at < w.__webglFramebuffer[rt].length; at++) i.deleteFramebuffer(w.__webglFramebuffer[rt][at]);
        else
          i.deleteFramebuffer(w.__webglFramebuffer[rt]);
        w.__webglDepthbuffer && i.deleteRenderbuffer(w.__webglDepthbuffer[rt]);
      }
    else {
      if (Array.isArray(w.__webglFramebuffer))
        for (let rt = 0; rt < w.__webglFramebuffer.length; rt++) i.deleteFramebuffer(w.__webglFramebuffer[rt]);
      else
        i.deleteFramebuffer(w.__webglFramebuffer);
      if (w.__webglDepthbuffer && i.deleteRenderbuffer(w.__webglDepthbuffer), w.__webglMultisampledFramebuffer && i.deleteFramebuffer(w.__webglMultisampledFramebuffer), w.__webglColorRenderbuffer)
        for (let rt = 0; rt < w.__webglColorRenderbuffer.length; rt++)
          w.__webglColorRenderbuffer[rt] && i.deleteRenderbuffer(w.__webglColorRenderbuffer[rt]);
      w.__webglDepthRenderbuffer && i.deleteRenderbuffer(w.__webglDepthRenderbuffer);
    }
    const $ = I.textures;
    for (let rt = 0, at = $.length; rt < at; rt++) {
      const q = n.get($[rt]);
      q.__webglTexture && (i.deleteTexture(q.__webglTexture), a.memory.textures--), n.remove($[rt]);
    }
    n.remove(I);
  }
  let R = 0;
  function P() {
    R = 0;
  }
  function B() {
    const I = R;
    return I >= r.maxTextures && console.warn("THREE.WebGLTextures: Trying to use " + I + " texture units while this GPU supports only " + r.maxTextures), R += 1, I;
  }
  function L(I) {
    const w = [];
    return w.push(I.wrapS), w.push(I.wrapT), w.push(I.wrapR || 0), w.push(I.magFilter), w.push(I.minFilter), w.push(I.anisotropy), w.push(I.internalFormat), w.push(I.format), w.push(I.type), w.push(I.generateMipmaps), w.push(I.premultiplyAlpha), w.push(I.flipY), w.push(I.unpackAlignment), w.push(I.colorSpace), w.join();
  }
  function N(I, w) {
    const $ = n.get(I);
    if (I.isVideoTexture && Bt(I), I.isRenderTargetTexture === !1 && I.isExternalTexture !== !0 && I.version > 0 && $.__version !== I.version) {
      const rt = I.image;
      if (rt === null)
        console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");
      else if (rt.complete === !1)
        console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");
      else {
        J($, I, w);
        return;
      }
    } else I.isExternalTexture && ($.__webglTexture = I.sourceTexture ? I.sourceTexture : null);
    e.bindTexture(i.TEXTURE_2D, $.__webglTexture, i.TEXTURE0 + w);
  }
  function O(I, w) {
    const $ = n.get(I);
    if (I.isRenderTargetTexture === !1 && I.version > 0 && $.__version !== I.version) {
      J($, I, w);
      return;
    }
    e.bindTexture(i.TEXTURE_2D_ARRAY, $.__webglTexture, i.TEXTURE0 + w);
  }
  function Y(I, w) {
    const $ = n.get(I);
    if (I.isRenderTargetTexture === !1 && I.version > 0 && $.__version !== I.version) {
      J($, I, w);
      return;
    }
    e.bindTexture(i.TEXTURE_3D, $.__webglTexture, i.TEXTURE0 + w);
  }
  function D(I, w) {
    const $ = n.get(I);
    if (I.version > 0 && $.__version !== I.version) {
      nt($, I, w);
      return;
    }
    e.bindTexture(i.TEXTURE_CUBE_MAP, $.__webglTexture, i.TEXTURE0 + w);
  }
  const k = {
    [eo]: i.REPEAT,
    [Ai]: i.CLAMP_TO_EDGE,
    [Hs]: i.MIRRORED_REPEAT
  }, F = {
    [Ke]: i.NEAREST,
    [eh]: i.NEAREST_MIPMAP_NEAREST,
    [ls]: i.NEAREST_MIPMAP_LINEAR,
    [yn]: i.LINEAR,
    [aa]: i.LINEAR_MIPMAP_NEAREST,
    [wi]: i.LINEAR_MIPMAP_LINEAR
  }, z = {
    [ah]: i.NEVER,
    [fh]: i.ALWAYS,
    [oh]: i.LESS,
    [wl]: i.LEQUAL,
    [ch]: i.EQUAL,
    [hh]: i.GEQUAL,
    [lh]: i.GREATER,
    [uh]: i.NOTEQUAL
  };
  function W(I, w) {
    if (w.type === Sn && t.has("OES_texture_float_linear") === !1 && (w.magFilter === yn || w.magFilter === aa || w.magFilter === ls || w.magFilter === wi || w.minFilter === yn || w.minFilter === aa || w.minFilter === ls || w.minFilter === wi) && console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."), i.texParameteri(I, i.TEXTURE_WRAP_S, k[w.wrapS]), i.texParameteri(I, i.TEXTURE_WRAP_T, k[w.wrapT]), (I === i.TEXTURE_3D || I === i.TEXTURE_2D_ARRAY) && i.texParameteri(I, i.TEXTURE_WRAP_R, k[w.wrapR]), i.texParameteri(I, i.TEXTURE_MAG_FILTER, F[w.magFilter]), i.texParameteri(I, i.TEXTURE_MIN_FILTER, F[w.minFilter]), w.compareFunction && (i.texParameteri(I, i.TEXTURE_COMPARE_MODE, i.COMPARE_REF_TO_TEXTURE), i.texParameteri(I, i.TEXTURE_COMPARE_FUNC, z[w.compareFunction])), t.has("EXT_texture_filter_anisotropic") === !0) {
      if (w.magFilter === Ke || w.minFilter !== ls && w.minFilter !== wi || w.type === Sn && t.has("OES_texture_float_linear") === !1) return;
      if (w.anisotropy > 1 || n.get(w).__currentAnisotropy) {
        const $ = t.get("EXT_texture_filter_anisotropic");
        i.texParameterf(I, $.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(w.anisotropy, r.getMaxAnisotropy())), n.get(w).__currentAnisotropy = w.anisotropy;
      }
    }
  }
  function ot(I, w) {
    let $ = !1;
    I.__webglInit === void 0 && (I.__webglInit = !0, w.addEventListener("dispose", v));
    const rt = w.source;
    let at = p.get(rt);
    at === void 0 && (at = {}, p.set(rt, at));
    const q = L(w);
    if (q !== I.__cacheKey) {
      at[q] === void 0 && (at[q] = {
        texture: i.createTexture(),
        usedTimes: 0
      }, a.memory.textures++, $ = !0), at[q].usedTimes++;
      const ct = at[I.__cacheKey];
      ct !== void 0 && (at[I.__cacheKey].usedTimes--, ct.usedTimes === 0 && y(w)), I.__cacheKey = q, I.__webglTexture = at[q].texture;
    }
    return $;
  }
  function Et(I, w, $) {
    return Math.floor(Math.floor(I / $) / w);
  }
  function At(I, w, $, rt) {
    const q = I.updateRanges;
    if (q.length === 0)
      e.texSubImage2D(i.TEXTURE_2D, 0, 0, 0, w.width, w.height, $, rt, w.data);
    else {
      q.sort((ut, Mt) => ut.start - Mt.start);
      let ct = 0;
      for (let ut = 1; ut < q.length; ut++) {
        const Mt = q[ct], Ut = q[ut], Ct = Mt.start + Mt.count, Tt = Et(Ut.start, w.width, 4), $t = Et(Mt.start, w.width, 4);
        Ut.start <= Ct + 1 && Tt === $t && Et(Ut.start + Ut.count - 1, w.width, 4) === Tt ? Mt.count = Math.max(
          Mt.count,
          Ut.start + Ut.count - Mt.start
        ) : (++ct, q[ct] = Ut);
      }
      q.length = ct + 1;
      const st = i.getParameter(i.UNPACK_ROW_LENGTH), lt = i.getParameter(i.UNPACK_SKIP_PIXELS), Dt = i.getParameter(i.UNPACK_SKIP_ROWS);
      i.pixelStorei(i.UNPACK_ROW_LENGTH, w.width);
      for (let ut = 0, Mt = q.length; ut < Mt; ut++) {
        const Ut = q[ut], Ct = Math.floor(Ut.start / 4), Tt = Math.ceil(Ut.count / 4), $t = Ct % w.width, G = Math.floor(Ct / w.width), pt = Tt, dt = 1;
        i.pixelStorei(i.UNPACK_SKIP_PIXELS, $t), i.pixelStorei(i.UNPACK_SKIP_ROWS, G), e.texSubImage2D(i.TEXTURE_2D, 0, $t, G, pt, dt, $, rt, w.data);
      }
      I.clearUpdateRanges(), i.pixelStorei(i.UNPACK_ROW_LENGTH, st), i.pixelStorei(i.UNPACK_SKIP_PIXELS, lt), i.pixelStorei(i.UNPACK_SKIP_ROWS, Dt);
    }
  }
  function J(I, w, $) {
    let rt = i.TEXTURE_2D;
    (w.isDataArrayTexture || w.isCompressedArrayTexture) && (rt = i.TEXTURE_2D_ARRAY), w.isData3DTexture && (rt = i.TEXTURE_3D);
    const at = ot(I, w), q = w.source;
    e.bindTexture(rt, I.__webglTexture, i.TEXTURE0 + $);
    const ct = n.get(q);
    if (q.version !== ct.__version || at === !0) {
      e.activeTexture(i.TEXTURE0 + $);
      const st = re.getPrimaries(re.workingColorSpace), lt = w.colorSpace === ti ? null : re.getPrimaries(w.colorSpace), Dt = w.colorSpace === ti || st === lt ? i.NONE : i.BROWSER_DEFAULT_WEBGL;
      i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL, w.flipY), i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL, w.premultiplyAlpha), i.pixelStorei(i.UNPACK_ALIGNMENT, w.unpackAlignment), i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL, Dt);
      let ut = M(w.image, !1, r.maxTextureSize);
      ut = ne(w, ut);
      const Mt = s.convert(w.format, w.colorSpace), Ut = s.convert(w.type);
      let Ct = E(w.internalFormat, Mt, Ut, w.colorSpace, w.isVideoTexture);
      W(rt, w);
      let Tt;
      const $t = w.mipmaps, G = w.isVideoTexture !== !0, pt = ct.__version === void 0 || at === !0, dt = q.dataReady, yt = h(w, ut);
      if (w.isDepthTexture)
        Ct = b(w.format === qr, w.type), pt && (G ? e.texStorage2D(i.TEXTURE_2D, 1, Ct, ut.width, ut.height) : e.texImage2D(i.TEXTURE_2D, 0, Ct, ut.width, ut.height, 0, Mt, Ut, null));
      else if (w.isDataTexture)
        if ($t.length > 0) {
          G && pt && e.texStorage2D(i.TEXTURE_2D, yt, Ct, $t[0].width, $t[0].height);
          for (let ht = 0, et = $t.length; ht < et; ht++)
            Tt = $t[ht], G ? dt && e.texSubImage2D(i.TEXTURE_2D, ht, 0, 0, Tt.width, Tt.height, Mt, Ut, Tt.data) : e.texImage2D(i.TEXTURE_2D, ht, Ct, Tt.width, Tt.height, 0, Mt, Ut, Tt.data);
          w.generateMipmaps = !1;
        } else
          G ? (pt && e.texStorage2D(i.TEXTURE_2D, yt, Ct, ut.width, ut.height), dt && At(w, ut, Mt, Ut)) : e.texImage2D(i.TEXTURE_2D, 0, Ct, ut.width, ut.height, 0, Mt, Ut, ut.data);
      else if (w.isCompressedTexture)
        if (w.isCompressedArrayTexture) {
          G && pt && e.texStorage3D(i.TEXTURE_2D_ARRAY, yt, Ct, $t[0].width, $t[0].height, ut.depth);
          for (let ht = 0, et = $t.length; ht < et; ht++)
            if (Tt = $t[ht], w.format !== gn)
              if (Mt !== null)
                if (G) {
                  if (dt)
                    if (w.layerUpdates.size > 0) {
                      const wt = Uc(Tt.width, Tt.height, w.format, w.type);
                      for (const Ht of w.layerUpdates) {
                        const ee = Tt.data.subarray(
                          Ht * wt / Tt.data.BYTES_PER_ELEMENT,
                          (Ht + 1) * wt / Tt.data.BYTES_PER_ELEMENT
                        );
                        e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY, ht, 0, 0, Ht, Tt.width, Tt.height, 1, Mt, ee);
                      }
                      w.clearLayerUpdates();
                    } else
                      e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY, ht, 0, 0, 0, Tt.width, Tt.height, ut.depth, Mt, Tt.data);
                } else
                  e.compressedTexImage3D(i.TEXTURE_2D_ARRAY, ht, Ct, Tt.width, Tt.height, ut.depth, 0, Tt.data, 0, 0);
              else
                console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");
            else
              G ? dt && e.texSubImage3D(i.TEXTURE_2D_ARRAY, ht, 0, 0, 0, Tt.width, Tt.height, ut.depth, Mt, Ut, Tt.data) : e.texImage3D(i.TEXTURE_2D_ARRAY, ht, Ct, Tt.width, Tt.height, ut.depth, 0, Mt, Ut, Tt.data);
        } else {
          G && pt && e.texStorage2D(i.TEXTURE_2D, yt, Ct, $t[0].width, $t[0].height);
          for (let ht = 0, et = $t.length; ht < et; ht++)
            Tt = $t[ht], w.format !== gn ? Mt !== null ? G ? dt && e.compressedTexSubImage2D(i.TEXTURE_2D, ht, 0, 0, Tt.width, Tt.height, Mt, Tt.data) : e.compressedTexImage2D(i.TEXTURE_2D, ht, Ct, Tt.width, Tt.height, 0, Tt.data) : console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()") : G ? dt && e.texSubImage2D(i.TEXTURE_2D, ht, 0, 0, Tt.width, Tt.height, Mt, Ut, Tt.data) : e.texImage2D(i.TEXTURE_2D, ht, Ct, Tt.width, Tt.height, 0, Mt, Ut, Tt.data);
        }
      else if (w.isDataArrayTexture)
        if (G) {
          if (pt && e.texStorage3D(i.TEXTURE_2D_ARRAY, yt, Ct, ut.width, ut.height, ut.depth), dt)
            if (w.layerUpdates.size > 0) {
              const ht = Uc(ut.width, ut.height, w.format, w.type);
              for (const et of w.layerUpdates) {
                const wt = ut.data.subarray(
                  et * ht / ut.data.BYTES_PER_ELEMENT,
                  (et + 1) * ht / ut.data.BYTES_PER_ELEMENT
                );
                e.texSubImage3D(i.TEXTURE_2D_ARRAY, 0, 0, 0, et, ut.width, ut.height, 1, Mt, Ut, wt);
              }
              w.clearLayerUpdates();
            } else
              e.texSubImage3D(i.TEXTURE_2D_ARRAY, 0, 0, 0, 0, ut.width, ut.height, ut.depth, Mt, Ut, ut.data);
        } else
          e.texImage3D(i.TEXTURE_2D_ARRAY, 0, Ct, ut.width, ut.height, ut.depth, 0, Mt, Ut, ut.data);
      else if (w.isData3DTexture)
        G ? (pt && e.texStorage3D(i.TEXTURE_3D, yt, Ct, ut.width, ut.height, ut.depth), dt && e.texSubImage3D(i.TEXTURE_3D, 0, 0, 0, 0, ut.width, ut.height, ut.depth, Mt, Ut, ut.data)) : e.texImage3D(i.TEXTURE_3D, 0, Ct, ut.width, ut.height, ut.depth, 0, Mt, Ut, ut.data);
      else if (w.isFramebufferTexture) {
        if (pt)
          if (G)
            e.texStorage2D(i.TEXTURE_2D, yt, Ct, ut.width, ut.height);
          else {
            let ht = ut.width, et = ut.height;
            for (let wt = 0; wt < yt; wt++)
              e.texImage2D(i.TEXTURE_2D, wt, Ct, ht, et, 0, Mt, Ut, null), ht >>= 1, et >>= 1;
          }
      } else if ($t.length > 0) {
        if (G && pt) {
          const ht = te($t[0]);
          e.texStorage2D(i.TEXTURE_2D, yt, Ct, ht.width, ht.height);
        }
        for (let ht = 0, et = $t.length; ht < et; ht++)
          Tt = $t[ht], G ? dt && e.texSubImage2D(i.TEXTURE_2D, ht, 0, 0, Mt, Ut, Tt) : e.texImage2D(i.TEXTURE_2D, ht, Ct, Mt, Ut, Tt);
        w.generateMipmaps = !1;
      } else if (G) {
        if (pt) {
          const ht = te(ut);
          e.texStorage2D(i.TEXTURE_2D, yt, Ct, ht.width, ht.height);
        }
        dt && e.texSubImage2D(i.TEXTURE_2D, 0, 0, 0, Mt, Ut, ut);
      } else
        e.texImage2D(i.TEXTURE_2D, 0, Ct, Mt, Ut, ut);
      _(w) && m(rt), ct.__version = q.version, w.onUpdate && w.onUpdate(w);
    }
    I.__version = w.version;
  }
  function nt(I, w, $) {
    if (w.image.length !== 6) return;
    const rt = ot(I, w), at = w.source;
    e.bindTexture(i.TEXTURE_CUBE_MAP, I.__webglTexture, i.TEXTURE0 + $);
    const q = n.get(at);
    if (at.version !== q.__version || rt === !0) {
      e.activeTexture(i.TEXTURE0 + $);
      const ct = re.getPrimaries(re.workingColorSpace), st = w.colorSpace === ti ? null : re.getPrimaries(w.colorSpace), lt = w.colorSpace === ti || ct === st ? i.NONE : i.BROWSER_DEFAULT_WEBGL;
      i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL, w.flipY), i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL, w.premultiplyAlpha), i.pixelStorei(i.UNPACK_ALIGNMENT, w.unpackAlignment), i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL, lt);
      const Dt = w.isCompressedTexture || w.image[0].isCompressedTexture, ut = w.image[0] && w.image[0].isDataTexture, Mt = [];
      for (let et = 0; et < 6; et++)
        !Dt && !ut ? Mt[et] = M(w.image[et], !0, r.maxCubemapSize) : Mt[et] = ut ? w.image[et].image : w.image[et], Mt[et] = ne(w, Mt[et]);
      const Ut = Mt[0], Ct = s.convert(w.format, w.colorSpace), Tt = s.convert(w.type), $t = E(w.internalFormat, Ct, Tt, w.colorSpace), G = w.isVideoTexture !== !0, pt = q.__version === void 0 || rt === !0, dt = at.dataReady;
      let yt = h(w, Ut);
      W(i.TEXTURE_CUBE_MAP, w);
      let ht;
      if (Dt) {
        G && pt && e.texStorage2D(i.TEXTURE_CUBE_MAP, yt, $t, Ut.width, Ut.height);
        for (let et = 0; et < 6; et++) {
          ht = Mt[et].mipmaps;
          for (let wt = 0; wt < ht.length; wt++) {
            const Ht = ht[wt];
            w.format !== gn ? Ct !== null ? G ? dt && e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + et, wt, 0, 0, Ht.width, Ht.height, Ct, Ht.data) : e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + et, wt, $t, Ht.width, Ht.height, 0, Ht.data) : console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()") : G ? dt && e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + et, wt, 0, 0, Ht.width, Ht.height, Ct, Tt, Ht.data) : e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + et, wt, $t, Ht.width, Ht.height, 0, Ct, Tt, Ht.data);
          }
        }
      } else {
        if (ht = w.mipmaps, G && pt) {
          ht.length > 0 && yt++;
          const et = te(Mt[0]);
          e.texStorage2D(i.TEXTURE_CUBE_MAP, yt, $t, et.width, et.height);
        }
        for (let et = 0; et < 6; et++)
          if (ut) {
            G ? dt && e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + et, 0, 0, 0, Mt[et].width, Mt[et].height, Ct, Tt, Mt[et].data) : e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + et, 0, $t, Mt[et].width, Mt[et].height, 0, Ct, Tt, Mt[et].data);
            for (let wt = 0; wt < ht.length; wt++) {
              const ee = ht[wt].image[et].image;
              G ? dt && e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + et, wt + 1, 0, 0, ee.width, ee.height, Ct, Tt, ee.data) : e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + et, wt + 1, $t, ee.width, ee.height, 0, Ct, Tt, ee.data);
            }
          } else {
            G ? dt && e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + et, 0, 0, 0, Ct, Tt, Mt[et]) : e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + et, 0, $t, Ct, Tt, Mt[et]);
            for (let wt = 0; wt < ht.length; wt++) {
              const Ht = ht[wt];
              G ? dt && e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + et, wt + 1, 0, 0, Ct, Tt, Ht.image[et]) : e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + et, wt + 1, $t, Ct, Tt, Ht.image[et]);
            }
          }
      }
      _(w) && m(i.TEXTURE_CUBE_MAP), q.__version = at.version, w.onUpdate && w.onUpdate(w);
    }
    I.__version = w.version;
  }
  function ft(I, w, $, rt, at, q) {
    const ct = s.convert($.format, $.colorSpace), st = s.convert($.type), lt = E($.internalFormat, ct, st, $.colorSpace), Dt = n.get(w), ut = n.get($);
    if (ut.__renderTarget = w, !Dt.__hasExternalTextures) {
      const Mt = Math.max(1, w.width >> q), Ut = Math.max(1, w.height >> q);
      at === i.TEXTURE_3D || at === i.TEXTURE_2D_ARRAY ? e.texImage3D(at, q, lt, Mt, Ut, w.depth, 0, ct, st, null) : e.texImage2D(at, q, lt, Mt, Ut, 0, ct, st, null);
    }
    e.bindFramebuffer(i.FRAMEBUFFER, I), Rt(w) ? o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER, rt, at, ut.__webglTexture, 0, Vt(w)) : (at === i.TEXTURE_2D || at >= i.TEXTURE_CUBE_MAP_POSITIVE_X && at <= i.TEXTURE_CUBE_MAP_NEGATIVE_Z) && i.framebufferTexture2D(i.FRAMEBUFFER, rt, at, ut.__webglTexture, q), e.bindFramebuffer(i.FRAMEBUFFER, null);
  }
  function Ft(I, w, $) {
    if (i.bindRenderbuffer(i.RENDERBUFFER, I), w.depthBuffer) {
      const rt = w.depthTexture, at = rt && rt.isDepthTexture ? rt.type : null, q = b(w.stencilBuffer, at), ct = w.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT, st = Vt(w);
      Rt(w) ? o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER, st, q, w.width, w.height) : $ ? i.renderbufferStorageMultisample(i.RENDERBUFFER, st, q, w.width, w.height) : i.renderbufferStorage(i.RENDERBUFFER, q, w.width, w.height), i.framebufferRenderbuffer(i.FRAMEBUFFER, ct, i.RENDERBUFFER, I);
    } else {
      const rt = w.textures;
      for (let at = 0; at < rt.length; at++) {
        const q = rt[at], ct = s.convert(q.format, q.colorSpace), st = s.convert(q.type), lt = E(q.internalFormat, ct, st, q.colorSpace), Dt = Vt(w);
        $ && Rt(w) === !1 ? i.renderbufferStorageMultisample(i.RENDERBUFFER, Dt, lt, w.width, w.height) : Rt(w) ? o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER, Dt, lt, w.width, w.height) : i.renderbufferStorage(i.RENDERBUFFER, lt, w.width, w.height);
      }
    }
    i.bindRenderbuffer(i.RENDERBUFFER, null);
  }
  function tt(I, w) {
    if (w && w.isWebGLCubeRenderTarget) throw new Error("Depth Texture with cube render targets is not supported");
    if (e.bindFramebuffer(i.FRAMEBUFFER, I), !(w.depthTexture && w.depthTexture.isDepthTexture))
      throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");
    const rt = n.get(w.depthTexture);
    rt.__renderTarget = w, (!rt.__webglTexture || w.depthTexture.image.width !== w.width || w.depthTexture.image.height !== w.height) && (w.depthTexture.image.width = w.width, w.depthTexture.image.height = w.height, w.depthTexture.needsUpdate = !0), N(w.depthTexture, 0);
    const at = rt.__webglTexture, q = Vt(w);
    if (w.depthTexture.format === Xr)
      Rt(w) ? o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER, i.DEPTH_ATTACHMENT, i.TEXTURE_2D, at, 0, q) : i.framebufferTexture2D(i.FRAMEBUFFER, i.DEPTH_ATTACHMENT, i.TEXTURE_2D, at, 0);
    else if (w.depthTexture.format === qr)
      Rt(w) ? o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER, i.DEPTH_STENCIL_ATTACHMENT, i.TEXTURE_2D, at, 0, q) : i.framebufferTexture2D(i.FRAMEBUFFER, i.DEPTH_STENCIL_ATTACHMENT, i.TEXTURE_2D, at, 0);
    else
      throw new Error("Unknown depthTexture format");
  }
  function j(I) {
    const w = n.get(I), $ = I.isWebGLCubeRenderTarget === !0;
    if (w.__boundDepthTexture !== I.depthTexture) {
      const rt = I.depthTexture;
      if (w.__depthDisposeCallback && w.__depthDisposeCallback(), rt) {
        const at = () => {
          delete w.__boundDepthTexture, delete w.__depthDisposeCallback, rt.removeEventListener("dispose", at);
        };
        rt.addEventListener("dispose", at), w.__depthDisposeCallback = at;
      }
      w.__boundDepthTexture = rt;
    }
    if (I.depthTexture && !w.__autoAllocateDepthBuffer) {
      if ($) throw new Error("target.depthTexture not supported in Cube render targets");
      const rt = I.texture.mipmaps;
      rt && rt.length > 0 ? tt(w.__webglFramebuffer[0], I) : tt(w.__webglFramebuffer, I);
    } else if ($) {
      w.__webglDepthbuffer = [];
      for (let rt = 0; rt < 6; rt++)
        if (e.bindFramebuffer(i.FRAMEBUFFER, w.__webglFramebuffer[rt]), w.__webglDepthbuffer[rt] === void 0)
          w.__webglDepthbuffer[rt] = i.createRenderbuffer(), Ft(w.__webglDepthbuffer[rt], I, !1);
        else {
          const at = I.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT, q = w.__webglDepthbuffer[rt];
          i.bindRenderbuffer(i.RENDERBUFFER, q), i.framebufferRenderbuffer(i.FRAMEBUFFER, at, i.RENDERBUFFER, q);
        }
    } else {
      const rt = I.texture.mipmaps;
      if (rt && rt.length > 0 ? e.bindFramebuffer(i.FRAMEBUFFER, w.__webglFramebuffer[0]) : e.bindFramebuffer(i.FRAMEBUFFER, w.__webglFramebuffer), w.__webglDepthbuffer === void 0)
        w.__webglDepthbuffer = i.createRenderbuffer(), Ft(w.__webglDepthbuffer, I, !1);
      else {
        const at = I.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT, q = w.__webglDepthbuffer;
        i.bindRenderbuffer(i.RENDERBUFFER, q), i.framebufferRenderbuffer(i.FRAMEBUFFER, at, i.RENDERBUFFER, q);
      }
    }
    e.bindFramebuffer(i.FRAMEBUFFER, null);
  }
  function bt(I, w, $) {
    const rt = n.get(I);
    w !== void 0 && ft(rt.__webglFramebuffer, I, I.texture, i.COLOR_ATTACHMENT0, i.TEXTURE_2D, 0), $ !== void 0 && j(I);
  }
  function U(I) {
    const w = I.texture, $ = n.get(I), rt = n.get(w);
    I.addEventListener("dispose", x);
    const at = I.textures, q = I.isWebGLCubeRenderTarget === !0, ct = at.length > 1;
    if (ct || (rt.__webglTexture === void 0 && (rt.__webglTexture = i.createTexture()), rt.__version = w.version, a.memory.textures++), q) {
      $.__webglFramebuffer = [];
      for (let st = 0; st < 6; st++)
        if (w.mipmaps && w.mipmaps.length > 0) {
          $.__webglFramebuffer[st] = [];
          for (let lt = 0; lt < w.mipmaps.length; lt++)
            $.__webglFramebuffer[st][lt] = i.createFramebuffer();
        } else
          $.__webglFramebuffer[st] = i.createFramebuffer();
    } else {
      if (w.mipmaps && w.mipmaps.length > 0) {
        $.__webglFramebuffer = [];
        for (let st = 0; st < w.mipmaps.length; st++)
          $.__webglFramebuffer[st] = i.createFramebuffer();
      } else
        $.__webglFramebuffer = i.createFramebuffer();
      if (ct)
        for (let st = 0, lt = at.length; st < lt; st++) {
          const Dt = n.get(at[st]);
          Dt.__webglTexture === void 0 && (Dt.__webglTexture = i.createTexture(), a.memory.textures++);
        }
      if (I.samples > 0 && Rt(I) === !1) {
        $.__webglMultisampledFramebuffer = i.createFramebuffer(), $.__webglColorRenderbuffer = [], e.bindFramebuffer(i.FRAMEBUFFER, $.__webglMultisampledFramebuffer);
        for (let st = 0; st < at.length; st++) {
          const lt = at[st];
          $.__webglColorRenderbuffer[st] = i.createRenderbuffer(), i.bindRenderbuffer(i.RENDERBUFFER, $.__webglColorRenderbuffer[st]);
          const Dt = s.convert(lt.format, lt.colorSpace), ut = s.convert(lt.type), Mt = E(lt.internalFormat, Dt, ut, lt.colorSpace, I.isXRRenderTarget === !0), Ut = Vt(I);
          i.renderbufferStorageMultisample(i.RENDERBUFFER, Ut, Mt, I.width, I.height), i.framebufferRenderbuffer(i.FRAMEBUFFER, i.COLOR_ATTACHMENT0 + st, i.RENDERBUFFER, $.__webglColorRenderbuffer[st]);
        }
        i.bindRenderbuffer(i.RENDERBUFFER, null), I.depthBuffer && ($.__webglDepthRenderbuffer = i.createRenderbuffer(), Ft($.__webglDepthRenderbuffer, I, !0)), e.bindFramebuffer(i.FRAMEBUFFER, null);
      }
    }
    if (q) {
      e.bindTexture(i.TEXTURE_CUBE_MAP, rt.__webglTexture), W(i.TEXTURE_CUBE_MAP, w);
      for (let st = 0; st < 6; st++)
        if (w.mipmaps && w.mipmaps.length > 0)
          for (let lt = 0; lt < w.mipmaps.length; lt++)
            ft($.__webglFramebuffer[st][lt], I, w, i.COLOR_ATTACHMENT0, i.TEXTURE_CUBE_MAP_POSITIVE_X + st, lt);
        else
          ft($.__webglFramebuffer[st], I, w, i.COLOR_ATTACHMENT0, i.TEXTURE_CUBE_MAP_POSITIVE_X + st, 0);
      _(w) && m(i.TEXTURE_CUBE_MAP), e.unbindTexture();
    } else if (ct) {
      for (let st = 0, lt = at.length; st < lt; st++) {
        const Dt = at[st], ut = n.get(Dt);
        let Mt = i.TEXTURE_2D;
        (I.isWebGL3DRenderTarget || I.isWebGLArrayRenderTarget) && (Mt = I.isWebGL3DRenderTarget ? i.TEXTURE_3D : i.TEXTURE_2D_ARRAY), e.bindTexture(Mt, ut.__webglTexture), W(Mt, Dt), ft($.__webglFramebuffer, I, Dt, i.COLOR_ATTACHMENT0 + st, Mt, 0), _(Dt) && m(Mt);
      }
      e.unbindTexture();
    } else {
      let st = i.TEXTURE_2D;
      if ((I.isWebGL3DRenderTarget || I.isWebGLArrayRenderTarget) && (st = I.isWebGL3DRenderTarget ? i.TEXTURE_3D : i.TEXTURE_2D_ARRAY), e.bindTexture(st, rt.__webglTexture), W(st, w), w.mipmaps && w.mipmaps.length > 0)
        for (let lt = 0; lt < w.mipmaps.length; lt++)
          ft($.__webglFramebuffer[lt], I, w, i.COLOR_ATTACHMENT0, st, lt);
      else
        ft($.__webglFramebuffer, I, w, i.COLOR_ATTACHMENT0, st, 0);
      _(w) && m(st), e.unbindTexture();
    }
    I.depthBuffer && j(I);
  }
  function St(I) {
    const w = I.textures;
    for (let $ = 0, rt = w.length; $ < rt; $++) {
      const at = w[$];
      if (_(at)) {
        const q = T(I), ct = n.get(at).__webglTexture;
        e.bindTexture(q, ct), m(q), e.unbindTexture();
      }
    }
  }
  const it = [], _t = [];
  function gt(I) {
    if (I.samples > 0) {
      if (Rt(I) === !1) {
        const w = I.textures, $ = I.width, rt = I.height;
        let at = i.COLOR_BUFFER_BIT;
        const q = I.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT, ct = n.get(I), st = w.length > 1;
        if (st)
          for (let Dt = 0; Dt < w.length; Dt++)
            e.bindFramebuffer(i.FRAMEBUFFER, ct.__webglMultisampledFramebuffer), i.framebufferRenderbuffer(i.FRAMEBUFFER, i.COLOR_ATTACHMENT0 + Dt, i.RENDERBUFFER, null), e.bindFramebuffer(i.FRAMEBUFFER, ct.__webglFramebuffer), i.framebufferTexture2D(i.DRAW_FRAMEBUFFER, i.COLOR_ATTACHMENT0 + Dt, i.TEXTURE_2D, null, 0);
        e.bindFramebuffer(i.READ_FRAMEBUFFER, ct.__webglMultisampledFramebuffer);
        const lt = I.texture.mipmaps;
        lt && lt.length > 0 ? e.bindFramebuffer(i.DRAW_FRAMEBUFFER, ct.__webglFramebuffer[0]) : e.bindFramebuffer(i.DRAW_FRAMEBUFFER, ct.__webglFramebuffer);
        for (let Dt = 0; Dt < w.length; Dt++) {
          if (I.resolveDepthBuffer && (I.depthBuffer && (at |= i.DEPTH_BUFFER_BIT), I.stencilBuffer && I.resolveStencilBuffer && (at |= i.STENCIL_BUFFER_BIT)), st) {
            i.framebufferRenderbuffer(i.READ_FRAMEBUFFER, i.COLOR_ATTACHMENT0, i.RENDERBUFFER, ct.__webglColorRenderbuffer[Dt]);
            const ut = n.get(w[Dt]).__webglTexture;
            i.framebufferTexture2D(i.DRAW_FRAMEBUFFER, i.COLOR_ATTACHMENT0, i.TEXTURE_2D, ut, 0);
          }
          i.blitFramebuffer(0, 0, $, rt, 0, 0, $, rt, at, i.NEAREST), c === !0 && (it.length = 0, _t.length = 0, it.push(i.COLOR_ATTACHMENT0 + Dt), I.depthBuffer && I.resolveDepthBuffer === !1 && (it.push(q), _t.push(q), i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER, _t)), i.invalidateFramebuffer(i.READ_FRAMEBUFFER, it));
        }
        if (e.bindFramebuffer(i.READ_FRAMEBUFFER, null), e.bindFramebuffer(i.DRAW_FRAMEBUFFER, null), st)
          for (let Dt = 0; Dt < w.length; Dt++) {
            e.bindFramebuffer(i.FRAMEBUFFER, ct.__webglMultisampledFramebuffer), i.framebufferRenderbuffer(i.FRAMEBUFFER, i.COLOR_ATTACHMENT0 + Dt, i.RENDERBUFFER, ct.__webglColorRenderbuffer[Dt]);
            const ut = n.get(w[Dt]).__webglTexture;
            e.bindFramebuffer(i.FRAMEBUFFER, ct.__webglFramebuffer), i.framebufferTexture2D(i.DRAW_FRAMEBUFFER, i.COLOR_ATTACHMENT0 + Dt, i.TEXTURE_2D, ut, 0);
          }
        e.bindFramebuffer(i.DRAW_FRAMEBUFFER, ct.__webglMultisampledFramebuffer);
      } else if (I.depthBuffer && I.resolveDepthBuffer === !1 && c) {
        const w = I.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT;
        i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER, [w]);
      }
    }
  }
  function Vt(I) {
    return Math.min(r.maxSamples, I.samples);
  }
  function Rt(I) {
    const w = n.get(I);
    return I.samples > 0 && t.has("WEBGL_multisampled_render_to_texture") === !0 && w.__useRenderToTexture !== !1;
  }
  function Bt(I) {
    const w = a.render.frame;
    u.get(I) !== w && (u.set(I, w), I.update());
  }
  function ne(I, w) {
    const $ = I.colorSpace, rt = I.format, at = I.type;
    return I.isCompressedTexture === !0 || I.isVideoTexture === !0 || $ !== hr && $ !== ti && (re.getTransfer($) === oe ? (rt !== gn || at !== kn) && console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.") : console.error("THREE.WebGLTextures: Unsupported texture color space:", $)), w;
  }
  function te(I) {
    return typeof HTMLImageElement < "u" && I instanceof HTMLImageElement ? (l.width = I.naturalWidth || I.width, l.height = I.naturalHeight || I.height) : typeof VideoFrame < "u" && I instanceof VideoFrame ? (l.width = I.displayWidth, l.height = I.displayHeight) : (l.width = I.width, l.height = I.height), l;
  }
  this.allocateTextureUnit = B, this.resetTextureUnits = P, this.setTexture2D = N, this.setTexture2DArray = O, this.setTexture3D = Y, this.setTextureCube = D, this.rebindTextures = bt, this.setupRenderTarget = U, this.updateRenderTargetMipmap = St, this.updateMultisampleRenderTarget = gt, this.setupDepthRenderbuffer = j, this.setupFrameBufferTexture = ft, this.useMultisampledRTT = Rt;
}
function Gm(i, t) {
  function e(n, r = ti) {
    let s;
    const a = re.getTransfer(r);
    if (n === kn) return i.UNSIGNED_BYTE;
    if (n === Ho) return i.UNSIGNED_SHORT_4_4_4_4;
    if (n === Go) return i.UNSIGNED_SHORT_5_5_5_1;
    if (n === Sl) return i.UNSIGNED_INT_5_9_9_9_REV;
    if (n === El) return i.UNSIGNED_INT_10F_11F_11F_REV;
    if (n === Ml) return i.BYTE;
    if (n === yl) return i.SHORT;
    if (n === Vr) return i.UNSIGNED_SHORT;
    if (n === ko) return i.INT;
    if (n === Ci) return i.UNSIGNED_INT;
    if (n === Sn) return i.FLOAT;
    if (n === es) return i.HALF_FLOAT;
    if (n === bl) return i.ALPHA;
    if (n === Tl) return i.RGB;
    if (n === gn) return i.RGBA;
    if (n === Xr) return i.DEPTH_COMPONENT;
    if (n === qr) return i.DEPTH_STENCIL;
    if (n === Vo) return i.RED;
    if (n === Wo) return i.RED_INTEGER;
    if (n === Al) return i.RG;
    if (n === Xo) return i.RG_INTEGER;
    if (n === qo) return i.RGBA_INTEGER;
    if (n === Is || n === Us || n === Ns || n === Fs)
      if (a === oe)
        if (s = t.get("WEBGL_compressed_texture_s3tc_srgb"), s !== null) {
          if (n === Is) return s.COMPRESSED_SRGB_S3TC_DXT1_EXT;
          if (n === Us) return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;
          if (n === Ns) return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;
          if (n === Fs) return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT;
        } else
          return null;
      else if (s = t.get("WEBGL_compressed_texture_s3tc"), s !== null) {
        if (n === Is) return s.COMPRESSED_RGB_S3TC_DXT1_EXT;
        if (n === Us) return s.COMPRESSED_RGBA_S3TC_DXT1_EXT;
        if (n === Ns) return s.COMPRESSED_RGBA_S3TC_DXT3_EXT;
        if (n === Fs) return s.COMPRESSED_RGBA_S3TC_DXT5_EXT;
      } else
        return null;
    if (n === no || n === io || n === ro || n === so)
      if (s = t.get("WEBGL_compressed_texture_pvrtc"), s !== null) {
        if (n === no) return s.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;
        if (n === io) return s.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;
        if (n === ro) return s.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;
        if (n === so) return s.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG;
      } else
        return null;
    if (n === ao || n === oo || n === co)
      if (s = t.get("WEBGL_compressed_texture_etc"), s !== null) {
        if (n === ao || n === oo) return a === oe ? s.COMPRESSED_SRGB8_ETC2 : s.COMPRESSED_RGB8_ETC2;
        if (n === co) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC : s.COMPRESSED_RGBA8_ETC2_EAC;
      } else
        return null;
    if (n === lo || n === uo || n === ho || n === fo || n === po || n === mo || n === go || n === _o || n === vo || n === xo || n === Mo || n === yo || n === So || n === Eo)
      if (s = t.get("WEBGL_compressed_texture_astc"), s !== null) {
        if (n === lo) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR : s.COMPRESSED_RGBA_ASTC_4x4_KHR;
        if (n === uo) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR : s.COMPRESSED_RGBA_ASTC_5x4_KHR;
        if (n === ho) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR : s.COMPRESSED_RGBA_ASTC_5x5_KHR;
        if (n === fo) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR : s.COMPRESSED_RGBA_ASTC_6x5_KHR;
        if (n === po) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR : s.COMPRESSED_RGBA_ASTC_6x6_KHR;
        if (n === mo) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR : s.COMPRESSED_RGBA_ASTC_8x5_KHR;
        if (n === go) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR : s.COMPRESSED_RGBA_ASTC_8x6_KHR;
        if (n === _o) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR : s.COMPRESSED_RGBA_ASTC_8x8_KHR;
        if (n === vo) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR : s.COMPRESSED_RGBA_ASTC_10x5_KHR;
        if (n === xo) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR : s.COMPRESSED_RGBA_ASTC_10x6_KHR;
        if (n === Mo) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR : s.COMPRESSED_RGBA_ASTC_10x8_KHR;
        if (n === yo) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR : s.COMPRESSED_RGBA_ASTC_10x10_KHR;
        if (n === So) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR : s.COMPRESSED_RGBA_ASTC_12x10_KHR;
        if (n === Eo) return a === oe ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR : s.COMPRESSED_RGBA_ASTC_12x12_KHR;
      } else
        return null;
    if (n === bo || n === To || n === Ao)
      if (s = t.get("EXT_texture_compression_bptc"), s !== null) {
        if (n === bo) return a === oe ? s.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : s.COMPRESSED_RGBA_BPTC_UNORM_EXT;
        if (n === To) return s.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;
        if (n === Ao) return s.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT;
      } else
        return null;
    if (n === wo || n === Ro || n === Co || n === Po)
      if (s = t.get("EXT_texture_compression_rgtc"), s !== null) {
        if (n === wo) return s.COMPRESSED_RED_RGTC1_EXT;
        if (n === Ro) return s.COMPRESSED_SIGNED_RED_RGTC1_EXT;
        if (n === Co) return s.COMPRESSED_RED_GREEN_RGTC2_EXT;
        if (n === Po) return s.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT;
      } else
        return null;
    return n === Wr ? i.UNSIGNED_INT_24_8 : i[n] !== void 0 ? i[n] : null;
  }
  return { convert: e };
}
const Vm = `
void main() {

	gl_Position = vec4( position, 1.0 );

}`, Wm = `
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
class Xm {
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
      const n = new kl(t.texture);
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
      const e = t.cameras[0].viewport, n = new rn({
        vertexShader: Vm,
        fragmentShader: Wm,
        uniforms: {
          depthColor: { value: this.texture },
          depthWidth: { value: e.z },
          depthHeight: { value: e.w }
        }
      });
      this.mesh = new Me(new Ni(20, 20), n);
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
class qm extends vr {
  /**
   * Constructs a new WebGL renderer.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   * @param {WebGL2RenderingContext} gl - The rendering context.
   */
  constructor(t, e) {
    super();
    const n = this;
    let r = null, s = 1, a = null, o = "local-floor", c = 1, l = null, u = null, d = null, p = null, f = null, g = null;
    const M = typeof XRWebGLBinding < "u", _ = new Xm(), m = {}, T = e.getContextAttributes();
    let E = null, b = null;
    const h = [], v = [], x = new qt();
    let A = null;
    const y = new tn();
    y.viewport = new ve();
    const S = new tn();
    S.viewport = new ve();
    const R = [y, S], P = new df();
    let B = null, L = null;
    this.cameraAutoUpdate = !0, this.enabled = !1, this.isPresenting = !1, this.getController = function(J) {
      let nt = h[J];
      return nt === void 0 && (nt = new Ca(), h[J] = nt), nt.getTargetRaySpace();
    }, this.getControllerGrip = function(J) {
      let nt = h[J];
      return nt === void 0 && (nt = new Ca(), h[J] = nt), nt.getGripSpace();
    }, this.getHand = function(J) {
      let nt = h[J];
      return nt === void 0 && (nt = new Ca(), h[J] = nt), nt.getHandSpace();
    };
    function N(J) {
      const nt = v.indexOf(J.inputSource);
      if (nt === -1)
        return;
      const ft = h[nt];
      ft !== void 0 && (ft.update(J.inputSource, J.frame, l || a), ft.dispatchEvent({ type: J.type, data: J.inputSource }));
    }
    function O() {
      r.removeEventListener("select", N), r.removeEventListener("selectstart", N), r.removeEventListener("selectend", N), r.removeEventListener("squeeze", N), r.removeEventListener("squeezestart", N), r.removeEventListener("squeezeend", N), r.removeEventListener("end", O), r.removeEventListener("inputsourceschange", Y);
      for (let J = 0; J < h.length; J++) {
        const nt = v[J];
        nt !== null && (v[J] = null, h[J].disconnect(nt));
      }
      B = null, L = null, _.reset();
      for (const J in m)
        delete m[J];
      t.setRenderTarget(E), f = null, p = null, d = null, r = null, b = null, At.stop(), n.isPresenting = !1, t.setPixelRatio(A), t.setSize(x.width, x.height, !1), n.dispatchEvent({ type: "sessionend" });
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
      return p !== null ? p : f;
    }, this.getBinding = function() {
      return d === null && M && (d = new XRWebGLBinding(r, e)), d;
    }, this.getFrame = function() {
      return g;
    }, this.getSession = function() {
      return r;
    }, this.setSession = async function(J) {
      if (r = J, r !== null) {
        if (E = t.getRenderTarget(), r.addEventListener("select", N), r.addEventListener("selectstart", N), r.addEventListener("selectend", N), r.addEventListener("squeeze", N), r.addEventListener("squeezestart", N), r.addEventListener("squeezeend", N), r.addEventListener("end", O), r.addEventListener("inputsourceschange", Y), T.xrCompatible !== !0 && await e.makeXRCompatible(), A = t.getPixelRatio(), t.getSize(x), M && "createProjectionLayer" in XRWebGLBinding.prototype) {
          let ft = null, Ft = null, tt = null;
          T.depth && (tt = T.stencil ? e.DEPTH24_STENCIL8 : e.DEPTH_COMPONENT24, ft = T.stencil ? qr : Xr, Ft = T.stencil ? Wr : Ci);
          const j = {
            colorFormat: e.RGBA8,
            depthFormat: tt,
            scaleFactor: s
          };
          d = this.getBinding(), p = d.createProjectionLayer(j), r.updateRenderState({ layers: [p] }), t.setPixelRatio(1), t.setSize(p.textureWidth, p.textureHeight, !1), b = new Pi(
            p.textureWidth,
            p.textureHeight,
            {
              format: gn,
              type: kn,
              depthTexture: new zl(p.textureWidth, p.textureHeight, Ft, void 0, void 0, void 0, void 0, void 0, void 0, ft),
              stencilBuffer: T.stencil,
              colorSpace: t.outputColorSpace,
              samples: T.antialias ? 4 : 0,
              resolveDepthBuffer: p.ignoreDepthValues === !1,
              resolveStencilBuffer: p.ignoreDepthValues === !1
            }
          );
        } else {
          const ft = {
            antialias: T.antialias,
            alpha: !0,
            depth: T.depth,
            stencil: T.stencil,
            framebufferScaleFactor: s
          };
          f = new XRWebGLLayer(r, e, ft), r.updateRenderState({ baseLayer: f }), t.setPixelRatio(1), t.setSize(f.framebufferWidth, f.framebufferHeight, !1), b = new Pi(
            f.framebufferWidth,
            f.framebufferHeight,
            {
              format: gn,
              type: kn,
              colorSpace: t.outputColorSpace,
              stencilBuffer: T.stencil,
              resolveDepthBuffer: f.ignoreDepthValues === !1,
              resolveStencilBuffer: f.ignoreDepthValues === !1
            }
          );
        }
        b.isXRRenderTarget = !0, this.setFoveation(c), l = null, a = await r.requestReferenceSpace(o), At.setContext(r), At.start(), n.isPresenting = !0, n.dispatchEvent({ type: "sessionstart" });
      }
    }, this.getEnvironmentBlendMode = function() {
      if (r !== null)
        return r.environmentBlendMode;
    }, this.getDepthTexture = function() {
      return _.getDepthTexture();
    };
    function Y(J) {
      for (let nt = 0; nt < J.removed.length; nt++) {
        const ft = J.removed[nt], Ft = v.indexOf(ft);
        Ft >= 0 && (v[Ft] = null, h[Ft].disconnect(ft));
      }
      for (let nt = 0; nt < J.added.length; nt++) {
        const ft = J.added[nt];
        let Ft = v.indexOf(ft);
        if (Ft === -1) {
          for (let j = 0; j < h.length; j++)
            if (j >= v.length) {
              v.push(ft), Ft = j;
              break;
            } else if (v[j] === null) {
              v[j] = ft, Ft = j;
              break;
            }
          if (Ft === -1) break;
        }
        const tt = h[Ft];
        tt && tt.connect(ft);
      }
    }
    const D = new X(), k = new X();
    function F(J, nt, ft) {
      D.setFromMatrixPosition(nt.matrixWorld), k.setFromMatrixPosition(ft.matrixWorld);
      const Ft = D.distanceTo(k), tt = nt.projectionMatrix.elements, j = ft.projectionMatrix.elements, bt = tt[14] / (tt[10] - 1), U = tt[14] / (tt[10] + 1), St = (tt[9] + 1) / tt[5], it = (tt[9] - 1) / tt[5], _t = (tt[8] - 1) / tt[0], gt = (j[8] + 1) / j[0], Vt = bt * _t, Rt = bt * gt, Bt = Ft / (-_t + gt), ne = Bt * -_t;
      if (nt.matrixWorld.decompose(J.position, J.quaternion, J.scale), J.translateX(ne), J.translateZ(Bt), J.matrixWorld.compose(J.position, J.quaternion, J.scale), J.matrixWorldInverse.copy(J.matrixWorld).invert(), tt[10] === -1)
        J.projectionMatrix.copy(nt.projectionMatrix), J.projectionMatrixInverse.copy(nt.projectionMatrixInverse);
      else {
        const te = bt + Bt, I = U + Bt, w = Vt - ne, $ = Rt + (Ft - ne), rt = St * U / I * te, at = it * U / I * te;
        J.projectionMatrix.makePerspective(w, $, rt, at, te, I), J.projectionMatrixInverse.copy(J.projectionMatrix).invert();
      }
    }
    function z(J, nt) {
      nt === null ? J.matrixWorld.copy(J.matrix) : J.matrixWorld.multiplyMatrices(nt.matrixWorld, J.matrix), J.matrixWorldInverse.copy(J.matrixWorld).invert();
    }
    this.updateCamera = function(J) {
      if (r === null) return;
      let nt = J.near, ft = J.far;
      _.texture !== null && (_.depthNear > 0 && (nt = _.depthNear), _.depthFar > 0 && (ft = _.depthFar)), P.near = S.near = y.near = nt, P.far = S.far = y.far = ft, (B !== P.near || L !== P.far) && (r.updateRenderState({
        depthNear: P.near,
        depthFar: P.far
      }), B = P.near, L = P.far), P.layers.mask = J.layers.mask | 6, y.layers.mask = P.layers.mask & 3, S.layers.mask = P.layers.mask & 5;
      const Ft = J.parent, tt = P.cameras;
      z(P, Ft);
      for (let j = 0; j < tt.length; j++)
        z(tt[j], Ft);
      tt.length === 2 ? F(P, y, S) : P.projectionMatrix.copy(y.projectionMatrix), W(J, P, Ft);
    };
    function W(J, nt, ft) {
      ft === null ? J.matrix.copy(nt.matrixWorld) : (J.matrix.copy(ft.matrixWorld), J.matrix.invert(), J.matrix.multiply(nt.matrixWorld)), J.matrix.decompose(J.position, J.quaternion, J.scale), J.updateMatrixWorld(!0), J.projectionMatrix.copy(nt.projectionMatrix), J.projectionMatrixInverse.copy(nt.projectionMatrixInverse), J.isPerspectiveCamera && (J.fov = Lo * 2 * Math.atan(1 / J.projectionMatrix.elements[5]), J.zoom = 1);
    }
    this.getCamera = function() {
      return P;
    }, this.getFoveation = function() {
      if (!(p === null && f === null))
        return c;
    }, this.setFoveation = function(J) {
      c = J, p !== null && (p.fixedFoveation = J), f !== null && f.fixedFoveation !== void 0 && (f.fixedFoveation = J);
    }, this.hasDepthSensing = function() {
      return _.texture !== null;
    }, this.getDepthSensingMesh = function() {
      return _.getMesh(P);
    }, this.getCameraTexture = function(J) {
      return m[J];
    };
    let ot = null;
    function Et(J, nt) {
      if (u = nt.getViewerPose(l || a), g = nt, u !== null) {
        const ft = u.views;
        f !== null && (t.setRenderTargetFramebuffer(b, f.framebuffer), t.setRenderTarget(b));
        let Ft = !1;
        ft.length !== P.cameras.length && (P.cameras.length = 0, Ft = !0);
        for (let U = 0; U < ft.length; U++) {
          const St = ft[U];
          let it = null;
          if (f !== null)
            it = f.getViewport(St);
          else {
            const gt = d.getViewSubImage(p, St);
            it = gt.viewport, U === 0 && (t.setRenderTargetTextures(
              b,
              gt.colorTexture,
              gt.depthStencilTexture
            ), t.setRenderTarget(b));
          }
          let _t = R[U];
          _t === void 0 && (_t = new tn(), _t.layers.enable(U), _t.viewport = new ve(), R[U] = _t), _t.matrix.fromArray(St.transform.matrix), _t.matrix.decompose(_t.position, _t.quaternion, _t.scale), _t.projectionMatrix.fromArray(St.projectionMatrix), _t.projectionMatrixInverse.copy(_t.projectionMatrix).invert(), _t.viewport.set(it.x, it.y, it.width, it.height), U === 0 && (P.matrix.copy(_t.matrix), P.matrix.decompose(P.position, P.quaternion, P.scale)), Ft === !0 && P.cameras.push(_t);
        }
        const tt = r.enabledFeatures;
        if (tt && tt.includes("depth-sensing") && r.depthUsage == "gpu-optimized" && M) {
          d = n.getBinding();
          const U = d.getDepthInformation(ft[0]);
          U && U.isValid && U.texture && _.init(U, r.renderState);
        }
        if (tt && tt.includes("camera-access") && M) {
          t.state.unbindTexture(), d = n.getBinding();
          for (let U = 0; U < ft.length; U++) {
            const St = ft[U].camera;
            if (St) {
              let it = m[St];
              it || (it = new kl(), m[St] = it);
              const _t = d.getCameraImage(St);
              it.sourceTexture = _t;
            }
          }
        }
      }
      for (let ft = 0; ft < h.length; ft++) {
        const Ft = v[ft], tt = h[ft];
        Ft !== null && tt !== void 0 && tt.update(Ft, nt, l || a);
      }
      ot && ot(J, nt), nt.detectedPlanes && n.dispatchEvent({ type: "planesdetected", data: nt }), g = null;
    }
    const At = new Vl();
    At.setAnimationLoop(Et), this.setAnimationLoop = function(J) {
      ot = J;
    }, this.dispose = function() {
    };
  }
}
const xi = /* @__PURE__ */ new Hn(), Ym = /* @__PURE__ */ new me();
function $m(i, t) {
  function e(_, m) {
    _.matrixAutoUpdate === !0 && _.updateMatrix(), m.value.copy(_.matrix);
  }
  function n(_, m) {
    m.color.getRGB(_.fogColor.value, Ul(i)), m.isFog ? (_.fogNear.value = m.near, _.fogFar.value = m.far) : m.isFogExp2 && (_.fogDensity.value = m.density);
  }
  function r(_, m, T, E, b) {
    m.isMeshBasicMaterial || m.isMeshLambertMaterial ? s(_, m) : m.isMeshToonMaterial ? (s(_, m), d(_, m)) : m.isMeshPhongMaterial ? (s(_, m), u(_, m)) : m.isMeshStandardMaterial ? (s(_, m), p(_, m), m.isMeshPhysicalMaterial && f(_, m, b)) : m.isMeshMatcapMaterial ? (s(_, m), g(_, m)) : m.isMeshDepthMaterial ? s(_, m) : m.isMeshDistanceMaterial ? (s(_, m), M(_, m)) : m.isMeshNormalMaterial ? s(_, m) : m.isLineBasicMaterial ? (a(_, m), m.isLineDashedMaterial && o(_, m)) : m.isPointsMaterial ? c(_, m, T, E) : m.isSpriteMaterial ? l(_, m) : m.isShadowMaterial ? (_.color.value.copy(m.color), _.opacity.value = m.opacity) : m.isShaderMaterial && (m.uniformsNeedUpdate = !1);
  }
  function s(_, m) {
    _.opacity.value = m.opacity, m.color && _.diffuse.value.copy(m.color), m.emissive && _.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity), m.map && (_.map.value = m.map, e(m.map, _.mapTransform)), m.alphaMap && (_.alphaMap.value = m.alphaMap, e(m.alphaMap, _.alphaMapTransform)), m.bumpMap && (_.bumpMap.value = m.bumpMap, e(m.bumpMap, _.bumpMapTransform), _.bumpScale.value = m.bumpScale, m.side === Ve && (_.bumpScale.value *= -1)), m.normalMap && (_.normalMap.value = m.normalMap, e(m.normalMap, _.normalMapTransform), _.normalScale.value.copy(m.normalScale), m.side === Ve && _.normalScale.value.negate()), m.displacementMap && (_.displacementMap.value = m.displacementMap, e(m.displacementMap, _.displacementMapTransform), _.displacementScale.value = m.displacementScale, _.displacementBias.value = m.displacementBias), m.emissiveMap && (_.emissiveMap.value = m.emissiveMap, e(m.emissiveMap, _.emissiveMapTransform)), m.specularMap && (_.specularMap.value = m.specularMap, e(m.specularMap, _.specularMapTransform)), m.alphaTest > 0 && (_.alphaTest.value = m.alphaTest);
    const T = t.get(m), E = T.envMap, b = T.envMapRotation;
    E && (_.envMap.value = E, xi.copy(b), xi.x *= -1, xi.y *= -1, xi.z *= -1, E.isCubeTexture && E.isRenderTargetTexture === !1 && (xi.y *= -1, xi.z *= -1), _.envMapRotation.value.setFromMatrix4(Ym.makeRotationFromEuler(xi)), _.flipEnvMap.value = E.isCubeTexture && E.isRenderTargetTexture === !1 ? -1 : 1, _.reflectivity.value = m.reflectivity, _.ior.value = m.ior, _.refractionRatio.value = m.refractionRatio), m.lightMap && (_.lightMap.value = m.lightMap, _.lightMapIntensity.value = m.lightMapIntensity, e(m.lightMap, _.lightMapTransform)), m.aoMap && (_.aoMap.value = m.aoMap, _.aoMapIntensity.value = m.aoMapIntensity, e(m.aoMap, _.aoMapTransform));
  }
  function a(_, m) {
    _.diffuse.value.copy(m.color), _.opacity.value = m.opacity, m.map && (_.map.value = m.map, e(m.map, _.mapTransform));
  }
  function o(_, m) {
    _.dashSize.value = m.dashSize, _.totalSize.value = m.dashSize + m.gapSize, _.scale.value = m.scale;
  }
  function c(_, m, T, E) {
    _.diffuse.value.copy(m.color), _.opacity.value = m.opacity, _.size.value = m.size * T, _.scale.value = E * 0.5, m.map && (_.map.value = m.map, e(m.map, _.uvTransform)), m.alphaMap && (_.alphaMap.value = m.alphaMap, e(m.alphaMap, _.alphaMapTransform)), m.alphaTest > 0 && (_.alphaTest.value = m.alphaTest);
  }
  function l(_, m) {
    _.diffuse.value.copy(m.color), _.opacity.value = m.opacity, _.rotation.value = m.rotation, m.map && (_.map.value = m.map, e(m.map, _.mapTransform)), m.alphaMap && (_.alphaMap.value = m.alphaMap, e(m.alphaMap, _.alphaMapTransform)), m.alphaTest > 0 && (_.alphaTest.value = m.alphaTest);
  }
  function u(_, m) {
    _.specular.value.copy(m.specular), _.shininess.value = Math.max(m.shininess, 1e-4);
  }
  function d(_, m) {
    m.gradientMap && (_.gradientMap.value = m.gradientMap);
  }
  function p(_, m) {
    _.metalness.value = m.metalness, m.metalnessMap && (_.metalnessMap.value = m.metalnessMap, e(m.metalnessMap, _.metalnessMapTransform)), _.roughness.value = m.roughness, m.roughnessMap && (_.roughnessMap.value = m.roughnessMap, e(m.roughnessMap, _.roughnessMapTransform)), m.envMap && (_.envMapIntensity.value = m.envMapIntensity);
  }
  function f(_, m, T) {
    _.ior.value = m.ior, m.sheen > 0 && (_.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen), _.sheenRoughness.value = m.sheenRoughness, m.sheenColorMap && (_.sheenColorMap.value = m.sheenColorMap, e(m.sheenColorMap, _.sheenColorMapTransform)), m.sheenRoughnessMap && (_.sheenRoughnessMap.value = m.sheenRoughnessMap, e(m.sheenRoughnessMap, _.sheenRoughnessMapTransform))), m.clearcoat > 0 && (_.clearcoat.value = m.clearcoat, _.clearcoatRoughness.value = m.clearcoatRoughness, m.clearcoatMap && (_.clearcoatMap.value = m.clearcoatMap, e(m.clearcoatMap, _.clearcoatMapTransform)), m.clearcoatRoughnessMap && (_.clearcoatRoughnessMap.value = m.clearcoatRoughnessMap, e(m.clearcoatRoughnessMap, _.clearcoatRoughnessMapTransform)), m.clearcoatNormalMap && (_.clearcoatNormalMap.value = m.clearcoatNormalMap, e(m.clearcoatNormalMap, _.clearcoatNormalMapTransform), _.clearcoatNormalScale.value.copy(m.clearcoatNormalScale), m.side === Ve && _.clearcoatNormalScale.value.negate())), m.dispersion > 0 && (_.dispersion.value = m.dispersion), m.iridescence > 0 && (_.iridescence.value = m.iridescence, _.iridescenceIOR.value = m.iridescenceIOR, _.iridescenceThicknessMinimum.value = m.iridescenceThicknessRange[0], _.iridescenceThicknessMaximum.value = m.iridescenceThicknessRange[1], m.iridescenceMap && (_.iridescenceMap.value = m.iridescenceMap, e(m.iridescenceMap, _.iridescenceMapTransform)), m.iridescenceThicknessMap && (_.iridescenceThicknessMap.value = m.iridescenceThicknessMap, e(m.iridescenceThicknessMap, _.iridescenceThicknessMapTransform))), m.transmission > 0 && (_.transmission.value = m.transmission, _.transmissionSamplerMap.value = T.texture, _.transmissionSamplerSize.value.set(T.width, T.height), m.transmissionMap && (_.transmissionMap.value = m.transmissionMap, e(m.transmissionMap, _.transmissionMapTransform)), _.thickness.value = m.thickness, m.thicknessMap && (_.thicknessMap.value = m.thicknessMap, e(m.thicknessMap, _.thicknessMapTransform)), _.attenuationDistance.value = m.attenuationDistance, _.attenuationColor.value.copy(m.attenuationColor)), m.anisotropy > 0 && (_.anisotropyVector.value.set(m.anisotropy * Math.cos(m.anisotropyRotation), m.anisotropy * Math.sin(m.anisotropyRotation)), m.anisotropyMap && (_.anisotropyMap.value = m.anisotropyMap, e(m.anisotropyMap, _.anisotropyMapTransform))), _.specularIntensity.value = m.specularIntensity, _.specularColor.value.copy(m.specularColor), m.specularColorMap && (_.specularColorMap.value = m.specularColorMap, e(m.specularColorMap, _.specularColorMapTransform)), m.specularIntensityMap && (_.specularIntensityMap.value = m.specularIntensityMap, e(m.specularIntensityMap, _.specularIntensityMapTransform));
  }
  function g(_, m) {
    m.matcap && (_.matcap.value = m.matcap);
  }
  function M(_, m) {
    const T = t.get(m).light;
    _.referencePosition.value.setFromMatrixPosition(T.matrixWorld), _.nearDistance.value = T.shadow.camera.near, _.farDistance.value = T.shadow.camera.far;
  }
  return {
    refreshFogUniforms: n,
    refreshMaterialUniforms: r
  };
}
function Km(i, t, e, n) {
  let r = {}, s = {}, a = [];
  const o = i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);
  function c(T, E) {
    const b = E.program;
    n.uniformBlockBinding(T, b);
  }
  function l(T, E) {
    let b = r[T.id];
    b === void 0 && (g(T), b = u(T), r[T.id] = b, T.addEventListener("dispose", _));
    const h = E.program;
    n.updateUBOMapping(T, h);
    const v = t.render.frame;
    s[T.id] !== v && (p(T), s[T.id] = v);
  }
  function u(T) {
    const E = d();
    T.__bindingPointIndex = E;
    const b = i.createBuffer(), h = T.__size, v = T.usage;
    return i.bindBuffer(i.UNIFORM_BUFFER, b), i.bufferData(i.UNIFORM_BUFFER, h, v), i.bindBuffer(i.UNIFORM_BUFFER, null), i.bindBufferBase(i.UNIFORM_BUFFER, E, b), b;
  }
  function d() {
    for (let T = 0; T < o; T++)
      if (a.indexOf(T) === -1)
        return a.push(T), T;
    return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."), 0;
  }
  function p(T) {
    const E = r[T.id], b = T.uniforms, h = T.__cache;
    i.bindBuffer(i.UNIFORM_BUFFER, E);
    for (let v = 0, x = b.length; v < x; v++) {
      const A = Array.isArray(b[v]) ? b[v] : [b[v]];
      for (let y = 0, S = A.length; y < S; y++) {
        const R = A[y];
        if (f(R, v, y, h) === !0) {
          const P = R.__offset, B = Array.isArray(R.value) ? R.value : [R.value];
          let L = 0;
          for (let N = 0; N < B.length; N++) {
            const O = B[N], Y = M(O);
            typeof O == "number" || typeof O == "boolean" ? (R.__data[0] = O, i.bufferSubData(i.UNIFORM_BUFFER, P + L, R.__data)) : O.isMatrix3 ? (R.__data[0] = O.elements[0], R.__data[1] = O.elements[1], R.__data[2] = O.elements[2], R.__data[3] = 0, R.__data[4] = O.elements[3], R.__data[5] = O.elements[4], R.__data[6] = O.elements[5], R.__data[7] = 0, R.__data[8] = O.elements[6], R.__data[9] = O.elements[7], R.__data[10] = O.elements[8], R.__data[11] = 0) : (O.toArray(R.__data, L), L += Y.storage / Float32Array.BYTES_PER_ELEMENT);
          }
          i.bufferSubData(i.UNIFORM_BUFFER, P, R.__data);
        }
      }
    }
    i.bindBuffer(i.UNIFORM_BUFFER, null);
  }
  function f(T, E, b, h) {
    const v = T.value, x = E + "_" + b;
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
  function g(T) {
    const E = T.uniforms;
    let b = 0;
    const h = 16;
    for (let x = 0, A = E.length; x < A; x++) {
      const y = Array.isArray(E[x]) ? E[x] : [E[x]];
      for (let S = 0, R = y.length; S < R; S++) {
        const P = y[S], B = Array.isArray(P.value) ? P.value : [P.value];
        for (let L = 0, N = B.length; L < N; L++) {
          const O = B[L], Y = M(O), D = b % h, k = D % Y.boundary, F = D + k;
          b += k, F !== 0 && h - F < Y.storage && (b += h - F), P.__data = new Float32Array(Y.storage / Float32Array.BYTES_PER_ELEMENT), P.__offset = b, b += Y.storage;
        }
      }
    }
    const v = b % h;
    return v > 0 && (b += h - v), T.__size = b, T.__cache = {}, this;
  }
  function M(T) {
    const E = {
      boundary: 0,
      // bytes
      storage: 0
      // bytes
    };
    return typeof T == "number" || typeof T == "boolean" ? (E.boundary = 4, E.storage = 4) : T.isVector2 ? (E.boundary = 8, E.storage = 8) : T.isVector3 || T.isColor ? (E.boundary = 16, E.storage = 12) : T.isVector4 ? (E.boundary = 16, E.storage = 16) : T.isMatrix3 ? (E.boundary = 48, E.storage = 48) : T.isMatrix4 ? (E.boundary = 64, E.storage = 64) : T.isTexture ? console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group.") : console.warn("THREE.WebGLRenderer: Unsupported uniform value type.", T), E;
  }
  function _(T) {
    const E = T.target;
    E.removeEventListener("dispose", _);
    const b = a.indexOf(E.__bindingPointIndex);
    a.splice(b, 1), i.deleteBuffer(r[E.id]), delete r[E.id], delete s[E.id];
  }
  function m() {
    for (const T in r)
      i.deleteBuffer(r[T]);
    a = [], r = {}, s = {};
  }
  return {
    bind: c,
    update: l,
    dispose: m
  };
}
class Zm {
  /**
   * Constructs a new WebGL renderer.
   *
   * @param {WebGLRenderer~Options} [parameters] - The configuration parameter.
   */
  constructor(t = {}) {
    const {
      canvas: e = ph(),
      context: n = null,
      depth: r = !0,
      stencil: s = !1,
      alpha: a = !1,
      antialias: o = !1,
      premultipliedAlpha: c = !0,
      preserveDrawingBuffer: l = !1,
      powerPreference: u = "default",
      failIfMajorPerformanceCaveat: d = !1,
      reversedDepthBuffer: p = !1
    } = t;
    this.isWebGLRenderer = !0;
    let f;
    if (n !== null) {
      if (typeof WebGLRenderingContext < "u" && n instanceof WebGLRenderingContext)
        throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");
      f = n.getContextAttributes().alpha;
    } else
      f = a;
    const g = new Uint32Array(4), M = new Int32Array(4);
    let _ = null, m = null;
    const T = [], E = [];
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
    const b = this;
    let h = !1;
    this._outputColorSpace = ke;
    let v = 0, x = 0, A = null, y = -1, S = null;
    const R = new ve(), P = new ve();
    let B = null;
    const L = new jt(0);
    let N = 0, O = e.width, Y = e.height, D = 1, k = null, F = null;
    const z = new ve(0, 0, O, Y), W = new ve(0, 0, O, Y);
    let ot = !1;
    const Et = new Ol();
    let At = !1, J = !1;
    const nt = new me(), ft = new X(), Ft = new ve(), tt = { background: null, fog: null, environment: null, overrideMaterial: null, isScene: !0 };
    let j = !1;
    function bt() {
      return A === null ? D : 1;
    }
    let U = n;
    function St(C, H) {
      return e.getContext(C, H);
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
        failIfMajorPerformanceCaveat: d
      };
      if ("setAttribute" in e && e.setAttribute("data-engine", `three.js r${zo}`), e.addEventListener("webglcontextlost", dt, !1), e.addEventListener("webglcontextrestored", yt, !1), e.addEventListener("webglcontextcreationerror", ht, !1), U === null) {
        const H = "webgl2";
        if (U = St(H, C), U === null)
          throw St(H) ? new Error("Error creating WebGL context with your selected attributes.") : new Error("Error creating WebGL context.");
      }
    } catch (C) {
      throw console.error("THREE.WebGLRenderer: " + C.message), C;
    }
    let it, _t, gt, Vt, Rt, Bt, ne, te, I, w, $, rt, at, q, ct, st, lt, Dt, ut, Mt, Ut, Ct, Tt, $t;
    function G() {
      it = new a0(U), it.init(), Ct = new Gm(U, it), _t = new jp(U, it, t, Ct), gt = new km(U, it), _t.reversedDepthBuffer && p && gt.buffers.depth.setReversed(!0), Vt = new l0(U), Rt = new wm(), Bt = new Hm(U, it, gt, Rt, _t, Ct, Vt), ne = new e0(b), te = new s0(b), I = new mf(U), Tt = new Jp(U, I), w = new o0(U, I, Vt, Tt), $ = new h0(U, w, I, Vt), ut = new u0(U, _t, Bt), st = new t0(Rt), rt = new Am(b, ne, te, it, _t, Tt, st), at = new $m(b, Rt), q = new Cm(), ct = new Nm(it), Dt = new Zp(b, ne, te, gt, $, f, c), lt = new Bm(b, $, _t), $t = new Km(U, Vt, _t, gt), Mt = new Qp(U, it, Vt), Ut = new c0(U, it, Vt), Vt.programs = rt.programs, b.capabilities = _t, b.extensions = it, b.properties = Rt, b.renderLists = q, b.shadowMap = lt, b.state = gt, b.info = Vt;
    }
    G();
    const pt = new qm(b, U);
    this.xr = pt, this.getContext = function() {
      return U;
    }, this.getContextAttributes = function() {
      return U.getContextAttributes();
    }, this.forceContextLoss = function() {
      const C = it.get("WEBGL_lose_context");
      C && C.loseContext();
    }, this.forceContextRestore = function() {
      const C = it.get("WEBGL_lose_context");
      C && C.restoreContext();
    }, this.getPixelRatio = function() {
      return D;
    }, this.setPixelRatio = function(C) {
      C !== void 0 && (D = C, this.setSize(O, Y, !1));
    }, this.getSize = function(C) {
      return C.set(O, Y);
    }, this.setSize = function(C, H, Z = !0) {
      if (pt.isPresenting) {
        console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");
        return;
      }
      O = C, Y = H, e.width = Math.floor(C * D), e.height = Math.floor(H * D), Z === !0 && (e.style.width = C + "px", e.style.height = H + "px"), this.setViewport(0, 0, C, H);
    }, this.getDrawingBufferSize = function(C) {
      return C.set(O * D, Y * D).floor();
    }, this.setDrawingBufferSize = function(C, H, Z) {
      O = C, Y = H, D = Z, e.width = Math.floor(C * Z), e.height = Math.floor(H * Z), this.setViewport(0, 0, C, H);
    }, this.getCurrentViewport = function(C) {
      return C.copy(R);
    }, this.getViewport = function(C) {
      return C.copy(z);
    }, this.setViewport = function(C, H, Z, Q) {
      C.isVector4 ? z.set(C.x, C.y, C.z, C.w) : z.set(C, H, Z, Q), gt.viewport(R.copy(z).multiplyScalar(D).round());
    }, this.getScissor = function(C) {
      return C.copy(W);
    }, this.setScissor = function(C, H, Z, Q) {
      C.isVector4 ? W.set(C.x, C.y, C.z, C.w) : W.set(C, H, Z, Q), gt.scissor(P.copy(W).multiplyScalar(D).round());
    }, this.getScissorTest = function() {
      return ot;
    }, this.setScissorTest = function(C) {
      gt.setScissorTest(ot = C);
    }, this.setOpaqueSort = function(C) {
      k = C;
    }, this.setTransparentSort = function(C) {
      F = C;
    }, this.getClearColor = function(C) {
      return C.copy(Dt.getClearColor());
    }, this.setClearColor = function() {
      Dt.setClearColor(...arguments);
    }, this.getClearAlpha = function() {
      return Dt.getClearAlpha();
    }, this.setClearAlpha = function() {
      Dt.setClearAlpha(...arguments);
    }, this.clear = function(C = !0, H = !0, Z = !0) {
      let Q = 0;
      if (C) {
        let V = !1;
        if (A !== null) {
          const xt = A.texture.format;
          V = xt === qo || xt === Xo || xt === Wo;
        }
        if (V) {
          const xt = A.texture.type, vt = xt === kn || xt === Ci || xt === Vr || xt === Wr || xt === Ho || xt === Go, It = Dt.getClearColor(), Lt = Dt.getClearAlpha(), kt = It.r, Gt = It.g, zt = It.b;
          vt ? (g[0] = kt, g[1] = Gt, g[2] = zt, g[3] = Lt, U.clearBufferuiv(U.COLOR, 0, g)) : (M[0] = kt, M[1] = Gt, M[2] = zt, M[3] = Lt, U.clearBufferiv(U.COLOR, 0, M));
        } else
          Q |= U.COLOR_BUFFER_BIT;
      }
      H && (Q |= U.DEPTH_BUFFER_BIT), Z && (Q |= U.STENCIL_BUFFER_BIT, this.state.buffers.stencil.setMask(4294967295)), U.clear(Q);
    }, this.clearColor = function() {
      this.clear(!0, !1, !1);
    }, this.clearDepth = function() {
      this.clear(!1, !0, !1);
    }, this.clearStencil = function() {
      this.clear(!1, !1, !0);
    }, this.dispose = function() {
      e.removeEventListener("webglcontextlost", dt, !1), e.removeEventListener("webglcontextrestored", yt, !1), e.removeEventListener("webglcontextcreationerror", ht, !1), Dt.dispose(), q.dispose(), ct.dispose(), Rt.dispose(), ne.dispose(), te.dispose(), $.dispose(), Tt.dispose(), $t.dispose(), rt.dispose(), pt.dispose(), pt.removeEventListener("sessionstart", he), pt.removeEventListener("sessionend", ue), Te.stop();
    };
    function dt(C) {
      C.preventDefault(), console.log("THREE.WebGLRenderer: Context Lost."), h = !0;
    }
    function yt() {
      console.log("THREE.WebGLRenderer: Context Restored."), h = !1;
      const C = Vt.autoReset, H = lt.enabled, Z = lt.autoUpdate, Q = lt.needsUpdate, V = lt.type;
      G(), Vt.autoReset = C, lt.enabled = H, lt.autoUpdate = Z, lt.needsUpdate = Q, lt.type = V;
    }
    function ht(C) {
      console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ", C.statusMessage);
    }
    function et(C) {
      const H = C.target;
      H.removeEventListener("dispose", et), wt(H);
    }
    function wt(C) {
      Ht(C), Rt.remove(C);
    }
    function Ht(C) {
      const H = Rt.get(C).programs;
      H !== void 0 && (H.forEach(function(Z) {
        rt.releaseProgram(Z);
      }), C.isShaderMaterial && rt.releaseShaderCache(C));
    }
    this.renderBufferDirect = function(C, H, Z, Q, V, xt) {
      H === null && (H = tt);
      const vt = V.isMesh && V.matrixWorld.determinant() < 0, It = Er(C, H, Z, Q, V);
      gt.setMaterial(Q, vt);
      let Lt = Z.index, kt = 1;
      if (Q.wireframe === !0) {
        if (Lt = w.getWireframeAttribute(Z), Lt === void 0) return;
        kt = 2;
      }
      const Gt = Z.drawRange, zt = Z.attributes.position;
      let Zt = Gt.start * kt, ae = (Gt.start + Gt.count) * kt;
      xt !== null && (Zt = Math.max(Zt, xt.start * kt), ae = Math.min(ae, (xt.start + xt.count) * kt)), Lt !== null ? (Zt = Math.max(Zt, 0), ae = Math.min(ae, Lt.count)) : zt != null && (Zt = Math.max(Zt, 0), ae = Math.min(ae, zt.count));
      const ge = ae - Zt;
      if (ge < 0 || ge === 1 / 0) return;
      Tt.setup(V, Q, It, Z, Lt);
      let le, ce = Mt;
      if (Lt !== null && (le = I.get(Lt), ce = Ut, ce.setIndex(le)), V.isMesh)
        Q.wireframe === !0 ? (gt.setLineWidth(Q.wireframeLinewidth * bt()), ce.setMode(U.LINES)) : ce.setMode(U.TRIANGLES);
      else if (V.isLine) {
        let Xt = Q.linewidth;
        Xt === void 0 && (Xt = 1), gt.setLineWidth(Xt * bt()), V.isLineSegments ? ce.setMode(U.LINES) : V.isLineLoop ? ce.setMode(U.LINE_LOOP) : ce.setMode(U.LINE_STRIP);
      } else V.isPoints ? ce.setMode(U.POINTS) : V.isSprite && ce.setMode(U.TRIANGLES);
      if (V.isBatchedMesh)
        if (V._multiDrawInstances !== null)
          Yr("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."), ce.renderMultiDrawInstances(V._multiDrawStarts, V._multiDrawCounts, V._multiDrawCount, V._multiDrawInstances);
        else if (it.get("WEBGL_multi_draw"))
          ce.renderMultiDraw(V._multiDrawStarts, V._multiDrawCounts, V._multiDrawCount);
        else {
          const Xt = V._multiDrawStarts, fe = V._multiDrawCounts, ie = V._multiDrawCount, Xe = Lt ? I.get(Lt).bytesPerElement : 1, Bi = Rt.get(Q).currentProgram.getUniforms();
          for (let qe = 0; qe < ie; qe++)
            Bi.setValue(U, "_gl_DrawID", qe), ce.render(Xt[qe] / Xe, fe[qe]);
        }
      else if (V.isInstancedMesh)
        ce.renderInstances(Zt, ge, V.count);
      else if (Z.isInstancedBufferGeometry) {
        const Xt = Z._maxInstanceCount !== void 0 ? Z._maxInstanceCount : 1 / 0, fe = Math.min(Z.instanceCount, Xt);
        ce.renderInstances(Zt, ge, fe);
      } else
        ce.render(Zt, ge);
    };
    function ee(C, H, Z) {
      C.transparent === !0 && C.side === On && C.forceSinglePass === !1 ? (C.side = Ve, C.needsUpdate = !0, vn(C, H, Z), C.side = ci, C.needsUpdate = !0, vn(C, H, Z), C.side = On) : vn(C, H, Z);
    }
    this.compile = function(C, H, Z = null) {
      Z === null && (Z = C), m = ct.get(Z), m.init(H), E.push(m), Z.traverseVisible(function(V) {
        V.isLight && V.layers.test(H.layers) && (m.pushLight(V), V.castShadow && m.pushShadow(V));
      }), C !== Z && C.traverseVisible(function(V) {
        V.isLight && V.layers.test(H.layers) && (m.pushLight(V), V.castShadow && m.pushShadow(V));
      }), m.setupLights();
      const Q = /* @__PURE__ */ new Set();
      return C.traverse(function(V) {
        if (!(V.isMesh || V.isPoints || V.isLine || V.isSprite))
          return;
        const xt = V.material;
        if (xt)
          if (Array.isArray(xt))
            for (let vt = 0; vt < xt.length; vt++) {
              const It = xt[vt];
              ee(It, Z, V), Q.add(It);
            }
          else
            ee(xt, Z, V), Q.add(xt);
      }), m = E.pop(), Q;
    }, this.compileAsync = function(C, H, Z = null) {
      const Q = this.compile(C, H, Z);
      return new Promise((V) => {
        function xt() {
          if (Q.forEach(function(vt) {
            Rt.get(vt).currentProgram.isReady() && Q.delete(vt);
          }), Q.size === 0) {
            V(C);
            return;
          }
          setTimeout(xt, 10);
        }
        it.get("KHR_parallel_shader_compile") !== null ? xt() : setTimeout(xt, 10);
      });
    };
    let Yt = null;
    function be(C) {
      Yt && Yt(C);
    }
    function he() {
      Te.stop();
    }
    function ue() {
      Te.start();
    }
    const Te = new Vl();
    Te.setAnimationLoop(be), typeof self < "u" && Te.setContext(self), this.setAnimationLoop = function(C) {
      Yt = C, pt.setAnimationLoop(C), C === null ? Te.stop() : Te.start();
    }, pt.addEventListener("sessionstart", he), pt.addEventListener("sessionend", ue), this.render = function(C, H) {
      if (H !== void 0 && H.isCamera !== !0) {
        console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");
        return;
      }
      if (h === !0) return;
      if (C.matrixWorldAutoUpdate === !0 && C.updateMatrixWorld(), H.parent === null && H.matrixWorldAutoUpdate === !0 && H.updateMatrixWorld(), pt.enabled === !0 && pt.isPresenting === !0 && (pt.cameraAutoUpdate === !0 && pt.updateCamera(H), H = pt.getCamera()), C.isScene === !0 && C.onBeforeRender(b, C, H, A), m = ct.get(C, E.length), m.init(H), E.push(m), nt.multiplyMatrices(H.projectionMatrix, H.matrixWorldInverse), Et.setFromProjectionMatrix(nt, En, H.reversedDepth), J = this.localClippingEnabled, At = st.init(this.clippingPlanes, J), _ = q.get(C, T.length), _.init(), T.push(_), pt.enabled === !0 && pt.isPresenting === !0) {
        const xt = b.xr.getDepthSensingMesh();
        xt !== null && Fi(xt, H, -1 / 0, b.sortObjects);
      }
      Fi(C, H, 0, b.sortObjects), _.finish(), b.sortObjects === !0 && _.sort(k, F), j = pt.enabled === !1 || pt.isPresenting === !1 || pt.hasDepthSensing() === !1, j && Dt.addToRenderList(_, C), this.info.render.frame++, At === !0 && st.beginShadows();
      const Z = m.state.shadowsArray;
      lt.render(Z, C, H), At === !0 && st.endShadows(), this.info.autoReset === !0 && this.info.reset();
      const Q = _.opaque, V = _.transmissive;
      if (m.setupLights(), H.isArrayCamera) {
        const xt = H.cameras;
        if (V.length > 0)
          for (let vt = 0, It = xt.length; vt < It; vt++) {
            const Lt = xt[vt];
            Wn(Q, V, C, Lt);
          }
        j && Dt.render(C);
        for (let vt = 0, It = xt.length; vt < It; vt++) {
          const Lt = xt[vt];
          cs(_, C, Lt, Lt.viewport);
        }
      } else
        V.length > 0 && Wn(Q, V, C, H), j && Dt.render(C), cs(_, C, H);
      A !== null && x === 0 && (Bt.updateMultisampleRenderTarget(A), Bt.updateRenderTargetMipmap(A)), C.isScene === !0 && C.onAfterRender(b, C, H), Tt.resetDefaultState(), y = -1, S = null, E.pop(), E.length > 0 ? (m = E[E.length - 1], At === !0 && st.setGlobalState(b.clippingPlanes, m.state.camera)) : m = null, T.pop(), T.length > 0 ? _ = T[T.length - 1] : _ = null;
    };
    function Fi(C, H, Z, Q) {
      if (C.visible === !1) return;
      if (C.layers.test(H.layers)) {
        if (C.isGroup)
          Z = C.renderOrder;
        else if (C.isLOD)
          C.autoUpdate === !0 && C.update(H);
        else if (C.isLight)
          m.pushLight(C), C.castShadow && m.pushShadow(C);
        else if (C.isSprite) {
          if (!C.frustumCulled || Et.intersectsSprite(C)) {
            Q && Ft.setFromMatrixPosition(C.matrixWorld).applyMatrix4(nt);
            const vt = $.update(C), It = C.material;
            It.visible && _.push(C, vt, It, Z, Ft.z, null);
          }
        } else if ((C.isMesh || C.isLine || C.isPoints) && (!C.frustumCulled || Et.intersectsObject(C))) {
          const vt = $.update(C), It = C.material;
          if (Q && (C.boundingSphere !== void 0 ? (C.boundingSphere === null && C.computeBoundingSphere(), Ft.copy(C.boundingSphere.center)) : (vt.boundingSphere === null && vt.computeBoundingSphere(), Ft.copy(vt.boundingSphere.center)), Ft.applyMatrix4(C.matrixWorld).applyMatrix4(nt)), Array.isArray(It)) {
            const Lt = vt.groups;
            for (let kt = 0, Gt = Lt.length; kt < Gt; kt++) {
              const zt = Lt[kt], Zt = It[zt.materialIndex];
              Zt && Zt.visible && _.push(C, vt, Zt, Z, Ft.z, zt);
            }
          } else It.visible && _.push(C, vt, It, Z, Ft.z, null);
        }
      }
      const xt = C.children;
      for (let vt = 0, It = xt.length; vt < It; vt++)
        Fi(xt[vt], H, Z, Q);
    }
    function cs(C, H, Z, Q) {
      const V = C.opaque, xt = C.transmissive, vt = C.transparent;
      m.setupLightsView(Z), At === !0 && st.setGlobalState(b.clippingPlanes, Z), Q && gt.viewport(R.copy(Q)), V.length > 0 && Tn(V, H, Z), xt.length > 0 && Tn(xt, H, Z), vt.length > 0 && Tn(vt, H, Z), gt.buffers.depth.setTest(!0), gt.buffers.depth.setMask(!0), gt.buffers.color.setMask(!0), gt.setPolygonOffset(!1);
    }
    function Wn(C, H, Z, Q) {
      if ((Z.isScene === !0 ? Z.overrideMaterial : null) !== null)
        return;
      m.state.transmissionRenderTarget[Q.id] === void 0 && (m.state.transmissionRenderTarget[Q.id] = new Pi(1, 1, {
        generateMipmaps: !0,
        type: it.has("EXT_color_buffer_half_float") || it.has("EXT_color_buffer_float") ? es : kn,
        minFilter: wi,
        samples: 4,
        stencilBuffer: s,
        resolveDepthBuffer: !1,
        resolveStencilBuffer: !1,
        colorSpace: re.workingColorSpace
      }));
      const xt = m.state.transmissionRenderTarget[Q.id], vt = Q.viewport || R;
      xt.setSize(vt.z * b.transmissionResolutionScale, vt.w * b.transmissionResolutionScale);
      const It = b.getRenderTarget(), Lt = b.getActiveCubeFace(), kt = b.getActiveMipmapLevel();
      b.setRenderTarget(xt), b.getClearColor(L), N = b.getClearAlpha(), N < 1 && b.setClearColor(16777215, 0.5), b.clear(), j && Dt.render(Z);
      const Gt = b.toneMapping;
      b.toneMapping = oi;
      const zt = Q.viewport;
      if (Q.viewport !== void 0 && (Q.viewport = void 0), m.setupLightsView(Q), At === !0 && st.setGlobalState(b.clippingPlanes, Q), Tn(C, Z, Q), Bt.updateMultisampleRenderTarget(xt), Bt.updateRenderTargetMipmap(xt), it.has("WEBGL_multisampled_render_to_texture") === !1) {
        let Zt = !1;
        for (let ae = 0, ge = H.length; ae < ge; ae++) {
          const le = H[ae], ce = le.object, Xt = le.geometry, fe = le.material, ie = le.group;
          if (fe.side === On && ce.layers.test(Q.layers)) {
            const Xe = fe.side;
            fe.side = Ve, fe.needsUpdate = !0, hi(ce, Z, Q, Xt, fe, ie), fe.side = Xe, fe.needsUpdate = !0, Zt = !0;
          }
        }
        Zt === !0 && (Bt.updateMultisampleRenderTarget(xt), Bt.updateRenderTargetMipmap(xt));
      }
      b.setRenderTarget(It, Lt, kt), b.setClearColor(L, N), zt !== void 0 && (Q.viewport = zt), b.toneMapping = Gt;
    }
    function Tn(C, H, Z) {
      const Q = H.isScene === !0 ? H.overrideMaterial : null;
      for (let V = 0, xt = C.length; V < xt; V++) {
        const vt = C[V], It = vt.object, Lt = vt.geometry, kt = vt.group;
        let Gt = vt.material;
        Gt.allowOverride === !0 && Q !== null && (Gt = Q), It.layers.test(Z.layers) && hi(It, H, Z, Lt, Gt, kt);
      }
    }
    function hi(C, H, Z, Q, V, xt) {
      C.onBeforeRender(b, H, Z, Q, V, xt), C.modelViewMatrix.multiplyMatrices(Z.matrixWorldInverse, C.matrixWorld), C.normalMatrix.getNormalMatrix(C.modelViewMatrix), V.onBeforeRender(b, H, Z, Q, C, xt), V.transparent === !0 && V.side === On && V.forceSinglePass === !1 ? (V.side = Ve, V.needsUpdate = !0, b.renderBufferDirect(Z, H, Q, V, C, xt), V.side = ci, V.needsUpdate = !0, b.renderBufferDirect(Z, H, Q, V, C, xt), V.side = On) : b.renderBufferDirect(Z, H, Q, V, C, xt), C.onAfterRender(b, H, Z, Q, V, xt);
    }
    function vn(C, H, Z) {
      H.isScene !== !0 && (H = tt);
      const Q = Rt.get(C), V = m.state.lights, xt = m.state.shadowsArray, vt = V.state.version, It = rt.getParameters(C, V.state, xt, H, Z), Lt = rt.getProgramCacheKey(It);
      let kt = Q.programs;
      Q.environment = C.isMeshStandardMaterial ? H.environment : null, Q.fog = H.fog, Q.envMap = (C.isMeshStandardMaterial ? te : ne).get(C.envMap || Q.environment), Q.envMapRotation = Q.environment !== null && C.envMap === null ? H.environmentRotation : C.envMapRotation, kt === void 0 && (C.addEventListener("dispose", et), kt = /* @__PURE__ */ new Map(), Q.programs = kt);
      let Gt = kt.get(Lt);
      if (Gt !== void 0) {
        if (Q.currentProgram === Gt && Q.lightsStateVersion === vt)
          return Sr(C, It), Gt;
      } else
        It.uniforms = rt.getUniforms(C), C.onBeforeCompile(It, b), Gt = rt.acquireProgram(It, Lt), kt.set(Lt, Gt), Q.uniforms = It.uniforms;
      const zt = Q.uniforms;
      return (!C.isShaderMaterial && !C.isRawShaderMaterial || C.clipping === !0) && (zt.clippingPlanes = st.uniform), Sr(C, It), Q.needsLights = br(C), Q.lightsStateVersion = vt, Q.needsLights && (zt.ambientLightColor.value = V.state.ambient, zt.lightProbe.value = V.state.probe, zt.directionalLights.value = V.state.directional, zt.directionalLightShadows.value = V.state.directionalShadow, zt.spotLights.value = V.state.spot, zt.spotLightShadows.value = V.state.spotShadow, zt.rectAreaLights.value = V.state.rectArea, zt.ltc_1.value = V.state.rectAreaLTC1, zt.ltc_2.value = V.state.rectAreaLTC2, zt.pointLights.value = V.state.point, zt.pointLightShadows.value = V.state.pointShadow, zt.hemisphereLights.value = V.state.hemi, zt.directionalShadowMap.value = V.state.directionalShadowMap, zt.directionalShadowMatrix.value = V.state.directionalShadowMatrix, zt.spotShadowMap.value = V.state.spotShadowMap, zt.spotLightMatrix.value = V.state.spotLightMatrix, zt.spotLightMap.value = V.state.spotLightMap, zt.pointShadowMap.value = V.state.pointShadowMap, zt.pointShadowMatrix.value = V.state.pointShadowMatrix), Q.currentProgram = Gt, Q.uniformsList = null, Gt;
    }
    function An(C) {
      if (C.uniformsList === null) {
        const H = C.currentProgram.getUniforms();
        C.uniformsList = Os.seqWithValue(H.seq, C.uniforms);
      }
      return C.uniformsList;
    }
    function Sr(C, H) {
      const Z = Rt.get(C);
      Z.outputColorSpace = H.outputColorSpace, Z.batching = H.batching, Z.batchingColor = H.batchingColor, Z.instancing = H.instancing, Z.instancingColor = H.instancingColor, Z.instancingMorph = H.instancingMorph, Z.skinning = H.skinning, Z.morphTargets = H.morphTargets, Z.morphNormals = H.morphNormals, Z.morphColors = H.morphColors, Z.morphTargetsCount = H.morphTargetsCount, Z.numClippingPlanes = H.numClippingPlanes, Z.numIntersection = H.numClipIntersection, Z.vertexAlphas = H.vertexAlphas, Z.vertexTangents = H.vertexTangents, Z.toneMapping = H.toneMapping;
    }
    function Er(C, H, Z, Q, V) {
      H.isScene !== !0 && (H = tt), Bt.resetTextureUnits();
      const xt = H.fog, vt = Q.isMeshStandardMaterial ? H.environment : null, It = A === null ? b.outputColorSpace : A.isXRRenderTarget === !0 ? A.texture.colorSpace : hr, Lt = (Q.isMeshStandardMaterial ? te : ne).get(Q.envMap || vt), kt = Q.vertexColors === !0 && !!Z.attributes.color && Z.attributes.color.itemSize === 4, Gt = !!Z.attributes.tangent && (!!Q.normalMap || Q.anisotropy > 0), zt = !!Z.morphAttributes.position, Zt = !!Z.morphAttributes.normal, ae = !!Z.morphAttributes.color;
      let ge = oi;
      Q.toneMapped && (A === null || A.isXRRenderTarget === !0) && (ge = b.toneMapping);
      const le = Z.morphAttributes.position || Z.morphAttributes.normal || Z.morphAttributes.color, ce = le !== void 0 ? le.length : 0, Xt = Rt.get(Q), fe = m.state.lights;
      if (At === !0 && (J === !0 || C !== S)) {
        const Ne = C === S && Q.id === y;
        st.setState(Q, C, Ne);
      }
      let ie = !1;
      Q.version === Xt.__version ? (Xt.needsLights && Xt.lightsStateVersion !== fe.state.version || Xt.outputColorSpace !== It || V.isBatchedMesh && Xt.batching === !1 || !V.isBatchedMesh && Xt.batching === !0 || V.isBatchedMesh && Xt.batchingColor === !0 && V.colorTexture === null || V.isBatchedMesh && Xt.batchingColor === !1 && V.colorTexture !== null || V.isInstancedMesh && Xt.instancing === !1 || !V.isInstancedMesh && Xt.instancing === !0 || V.isSkinnedMesh && Xt.skinning === !1 || !V.isSkinnedMesh && Xt.skinning === !0 || V.isInstancedMesh && Xt.instancingColor === !0 && V.instanceColor === null || V.isInstancedMesh && Xt.instancingColor === !1 && V.instanceColor !== null || V.isInstancedMesh && Xt.instancingMorph === !0 && V.morphTexture === null || V.isInstancedMesh && Xt.instancingMorph === !1 && V.morphTexture !== null || Xt.envMap !== Lt || Q.fog === !0 && Xt.fog !== xt || Xt.numClippingPlanes !== void 0 && (Xt.numClippingPlanes !== st.numPlanes || Xt.numIntersection !== st.numIntersection) || Xt.vertexAlphas !== kt || Xt.vertexTangents !== Gt || Xt.morphTargets !== zt || Xt.morphNormals !== Zt || Xt.morphColors !== ae || Xt.toneMapping !== ge || Xt.morphTargetsCount !== ce) && (ie = !0) : (ie = !0, Xt.__version = Q.version);
      let Xe = Xt.currentProgram;
      ie === !0 && (Xe = vn(Q, H, V));
      let Bi = !1, qe = !1, Tr = !1;
      const de = Xe.getUniforms(), Ze = Xt.uniforms;
      if (gt.useProgram(Xe.program) && (Bi = !0, qe = !0, Tr = !0), Q.id !== y && (y = Q.id, qe = !0), Bi || S !== C) {
        gt.buffers.depth.getReversed() && C.reversedDepth !== !0 && (C._reversedDepth = !0, C.updateProjectionMatrix()), de.setValue(U, "projectionMatrix", C.projectionMatrix), de.setValue(U, "viewMatrix", C.matrixWorldInverse);
        const Oe = de.map.cameraPosition;
        Oe !== void 0 && Oe.setValue(U, ft.setFromMatrixPosition(C.matrixWorld)), _t.logarithmicDepthBuffer && de.setValue(
          U,
          "logDepthBufFC",
          2 / (Math.log(C.far + 1) / Math.LN2)
        ), (Q.isMeshPhongMaterial || Q.isMeshToonMaterial || Q.isMeshLambertMaterial || Q.isMeshBasicMaterial || Q.isMeshStandardMaterial || Q.isShaderMaterial) && de.setValue(U, "isOrthographic", C.isOrthographicCamera === !0), S !== C && (S = C, qe = !0, Tr = !0);
      }
      if (V.isSkinnedMesh) {
        de.setOptional(U, V, "bindMatrix"), de.setOptional(U, V, "bindMatrixInverse");
        const Ne = V.skeleton;
        Ne && (Ne.boneTexture === null && Ne.computeBoneTexture(), de.setValue(U, "boneTexture", Ne.boneTexture, Bt));
      }
      V.isBatchedMesh && (de.setOptional(U, V, "batchingTexture"), de.setValue(U, "batchingTexture", V._matricesTexture, Bt), de.setOptional(U, V, "batchingIdTexture"), de.setValue(U, "batchingIdTexture", V._indirectTexture, Bt), de.setOptional(U, V, "batchingColorTexture"), V._colorsTexture !== null && de.setValue(U, "batchingColorTexture", V._colorsTexture, Bt));
      const Je = Z.morphAttributes;
      if ((Je.position !== void 0 || Je.normal !== void 0 || Je.color !== void 0) && ut.update(V, Z, Xe), (qe || Xt.receiveShadow !== V.receiveShadow) && (Xt.receiveShadow = V.receiveShadow, de.setValue(U, "receiveShadow", V.receiveShadow)), Q.isMeshGouraudMaterial && Q.envMap !== null && (Ze.envMap.value = Lt, Ze.flipEnvMap.value = Lt.isCubeTexture && Lt.isRenderTargetTexture === !1 ? -1 : 1), Q.isMeshStandardMaterial && Q.envMap === null && H.environment !== null && (Ze.envMapIntensity.value = H.environmentIntensity), qe && (de.setValue(U, "toneMappingExposure", b.toneMappingExposure), Xt.needsLights && Oi(Ze, Tr), xt && Q.fog === !0 && at.refreshFogUniforms(Ze, xt), at.refreshMaterialUniforms(Ze, Q, D, Y, m.state.transmissionRenderTarget[C.id]), Os.upload(U, An(Xt), Ze, Bt)), Q.isShaderMaterial && Q.uniformsNeedUpdate === !0 && (Os.upload(U, An(Xt), Ze, Bt), Q.uniformsNeedUpdate = !1), Q.isSpriteMaterial && de.setValue(U, "center", V.center), de.setValue(U, "modelViewMatrix", V.modelViewMatrix), de.setValue(U, "normalMatrix", V.normalMatrix), de.setValue(U, "modelMatrix", V.matrixWorld), Q.isShaderMaterial || Q.isRawShaderMaterial) {
        const Ne = Q.uniformsGroups;
        for (let Oe = 0, ra = Ne.length; Oe < ra; Oe++) {
          const fi = Ne[Oe];
          $t.update(fi, Xe), $t.bind(fi, Xe);
        }
      }
      return Xe;
    }
    function Oi(C, H) {
      C.ambientLightColor.needsUpdate = H, C.lightProbe.needsUpdate = H, C.directionalLights.needsUpdate = H, C.directionalLightShadows.needsUpdate = H, C.pointLights.needsUpdate = H, C.pointLightShadows.needsUpdate = H, C.spotLights.needsUpdate = H, C.spotLightShadows.needsUpdate = H, C.rectAreaLights.needsUpdate = H, C.hemisphereLights.needsUpdate = H;
    }
    function br(C) {
      return C.isMeshLambertMaterial || C.isMeshToonMaterial || C.isMeshPhongMaterial || C.isMeshStandardMaterial || C.isShadowMaterial || C.isShaderMaterial && C.lights === !0;
    }
    this.getActiveCubeFace = function() {
      return v;
    }, this.getActiveMipmapLevel = function() {
      return x;
    }, this.getRenderTarget = function() {
      return A;
    }, this.setRenderTargetTextures = function(C, H, Z) {
      const Q = Rt.get(C);
      Q.__autoAllocateDepthBuffer = C.resolveDepthBuffer === !1, Q.__autoAllocateDepthBuffer === !1 && (Q.__useRenderToTexture = !1), Rt.get(C.texture).__webglTexture = H, Rt.get(C.depthTexture).__webglTexture = Q.__autoAllocateDepthBuffer ? void 0 : Z, Q.__hasExternalTextures = !0;
    }, this.setRenderTargetFramebuffer = function(C, H) {
      const Z = Rt.get(C);
      Z.__webglFramebuffer = H, Z.__useDefaultFramebuffer = H === void 0;
    };
    const Nt = U.createFramebuffer();
    this.setRenderTarget = function(C, H = 0, Z = 0) {
      A = C, v = H, x = Z;
      let Q = !0, V = null, xt = !1, vt = !1;
      if (C) {
        const Lt = Rt.get(C);
        if (Lt.__useDefaultFramebuffer !== void 0)
          gt.bindFramebuffer(U.FRAMEBUFFER, null), Q = !1;
        else if (Lt.__webglFramebuffer === void 0)
          Bt.setupRenderTarget(C);
        else if (Lt.__hasExternalTextures)
          Bt.rebindTextures(C, Rt.get(C.texture).__webglTexture, Rt.get(C.depthTexture).__webglTexture);
        else if (C.depthBuffer) {
          const zt = C.depthTexture;
          if (Lt.__boundDepthTexture !== zt) {
            if (zt !== null && Rt.has(zt) && (C.width !== zt.image.width || C.height !== zt.image.height))
              throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");
            Bt.setupDepthRenderbuffer(C);
          }
        }
        const kt = C.texture;
        (kt.isData3DTexture || kt.isDataArrayTexture || kt.isCompressedArrayTexture) && (vt = !0);
        const Gt = Rt.get(C).__webglFramebuffer;
        C.isWebGLCubeRenderTarget ? (Array.isArray(Gt[H]) ? V = Gt[H][Z] : V = Gt[H], xt = !0) : C.samples > 0 && Bt.useMultisampledRTT(C) === !1 ? V = Rt.get(C).__webglMultisampledFramebuffer : Array.isArray(Gt) ? V = Gt[Z] : V = Gt, R.copy(C.viewport), P.copy(C.scissor), B = C.scissorTest;
      } else
        R.copy(z).multiplyScalar(D).floor(), P.copy(W).multiplyScalar(D).floor(), B = ot;
      if (Z !== 0 && (V = Nt), gt.bindFramebuffer(U.FRAMEBUFFER, V) && Q && gt.drawBuffers(C, V), gt.viewport(R), gt.scissor(P), gt.setScissorTest(B), xt) {
        const Lt = Rt.get(C.texture);
        U.framebufferTexture2D(U.FRAMEBUFFER, U.COLOR_ATTACHMENT0, U.TEXTURE_CUBE_MAP_POSITIVE_X + H, Lt.__webglTexture, Z);
      } else if (vt) {
        const Lt = H;
        for (let kt = 0; kt < C.textures.length; kt++) {
          const Gt = Rt.get(C.textures[kt]);
          U.framebufferTextureLayer(U.FRAMEBUFFER, U.COLOR_ATTACHMENT0 + kt, Gt.__webglTexture, Z, Lt);
        }
      } else if (C !== null && Z !== 0) {
        const Lt = Rt.get(C.texture);
        U.framebufferTexture2D(U.FRAMEBUFFER, U.COLOR_ATTACHMENT0, U.TEXTURE_2D, Lt.__webglTexture, Z);
      }
      y = -1;
    }, this.readRenderTargetPixels = function(C, H, Z, Q, V, xt, vt, It = 0) {
      if (!(C && C.isWebGLRenderTarget)) {
        console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");
        return;
      }
      let Lt = Rt.get(C).__webglFramebuffer;
      if (C.isWebGLCubeRenderTarget && vt !== void 0 && (Lt = Lt[vt]), Lt) {
        gt.bindFramebuffer(U.FRAMEBUFFER, Lt);
        try {
          const kt = C.textures[It], Gt = kt.format, zt = kt.type;
          if (!_t.textureFormatReadable(Gt)) {
            console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");
            return;
          }
          if (!_t.textureTypeReadable(zt)) {
            console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");
            return;
          }
          H >= 0 && H <= C.width - Q && Z >= 0 && Z <= C.height - V && (C.textures.length > 1 && U.readBuffer(U.COLOR_ATTACHMENT0 + It), U.readPixels(H, Z, Q, V, Ct.convert(Gt), Ct.convert(zt), xt));
        } finally {
          const kt = A !== null ? Rt.get(A).__webglFramebuffer : null;
          gt.bindFramebuffer(U.FRAMEBUFFER, kt);
        }
      }
    }, this.readRenderTargetPixelsAsync = async function(C, H, Z, Q, V, xt, vt, It = 0) {
      if (!(C && C.isWebGLRenderTarget))
        throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");
      let Lt = Rt.get(C).__webglFramebuffer;
      if (C.isWebGLCubeRenderTarget && vt !== void 0 && (Lt = Lt[vt]), Lt)
        if (H >= 0 && H <= C.width - Q && Z >= 0 && Z <= C.height - V) {
          gt.bindFramebuffer(U.FRAMEBUFFER, Lt);
          const kt = C.textures[It], Gt = kt.format, zt = kt.type;
          if (!_t.textureFormatReadable(Gt))
            throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");
          if (!_t.textureTypeReadable(zt))
            throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");
          const Zt = U.createBuffer();
          U.bindBuffer(U.PIXEL_PACK_BUFFER, Zt), U.bufferData(U.PIXEL_PACK_BUFFER, xt.byteLength, U.STREAM_READ), C.textures.length > 1 && U.readBuffer(U.COLOR_ATTACHMENT0 + It), U.readPixels(H, Z, Q, V, Ct.convert(Gt), Ct.convert(zt), 0);
          const ae = A !== null ? Rt.get(A).__webglFramebuffer : null;
          gt.bindFramebuffer(U.FRAMEBUFFER, ae);
          const ge = U.fenceSync(U.SYNC_GPU_COMMANDS_COMPLETE, 0);
          return U.flush(), await mh(U, ge, 4), U.bindBuffer(U.PIXEL_PACK_BUFFER, Zt), U.getBufferSubData(U.PIXEL_PACK_BUFFER, 0, xt), U.deleteBuffer(Zt), U.deleteSync(ge), xt;
        } else
          throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.");
    }, this.copyFramebufferToTexture = function(C, H = null, Z = 0) {
      const Q = Math.pow(2, -Z), V = Math.floor(C.image.width * Q), xt = Math.floor(C.image.height * Q), vt = H !== null ? H.x : 0, It = H !== null ? H.y : 0;
      Bt.setTexture2D(C, 0), U.copyTexSubImage2D(U.TEXTURE_2D, Z, 0, 0, vt, It, V, xt), gt.unbindTexture();
    };
    const Wt = U.createFramebuffer(), Pe = U.createFramebuffer();
    this.copyTextureToTexture = function(C, H, Z = null, Q = null, V = 0, xt = null) {
      xt === null && (V !== 0 ? (Yr("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."), xt = V, V = 0) : xt = 0);
      let vt, It, Lt, kt, Gt, zt, Zt, ae, ge;
      const le = C.isCompressedTexture ? C.mipmaps[xt] : C.image;
      if (Z !== null)
        vt = Z.max.x - Z.min.x, It = Z.max.y - Z.min.y, Lt = Z.isBox3 ? Z.max.z - Z.min.z : 1, kt = Z.min.x, Gt = Z.min.y, zt = Z.isBox3 ? Z.min.z : 0;
      else {
        const Je = Math.pow(2, -V);
        vt = Math.floor(le.width * Je), It = Math.floor(le.height * Je), C.isDataArrayTexture ? Lt = le.depth : C.isData3DTexture ? Lt = Math.floor(le.depth * Je) : Lt = 1, kt = 0, Gt = 0, zt = 0;
      }
      Q !== null ? (Zt = Q.x, ae = Q.y, ge = Q.z) : (Zt = 0, ae = 0, ge = 0);
      const ce = Ct.convert(H.format), Xt = Ct.convert(H.type);
      let fe;
      H.isData3DTexture ? (Bt.setTexture3D(H, 0), fe = U.TEXTURE_3D) : H.isDataArrayTexture || H.isCompressedArrayTexture ? (Bt.setTexture2DArray(H, 0), fe = U.TEXTURE_2D_ARRAY) : (Bt.setTexture2D(H, 0), fe = U.TEXTURE_2D), U.pixelStorei(U.UNPACK_FLIP_Y_WEBGL, H.flipY), U.pixelStorei(U.UNPACK_PREMULTIPLY_ALPHA_WEBGL, H.premultiplyAlpha), U.pixelStorei(U.UNPACK_ALIGNMENT, H.unpackAlignment);
      const ie = U.getParameter(U.UNPACK_ROW_LENGTH), Xe = U.getParameter(U.UNPACK_IMAGE_HEIGHT), Bi = U.getParameter(U.UNPACK_SKIP_PIXELS), qe = U.getParameter(U.UNPACK_SKIP_ROWS), Tr = U.getParameter(U.UNPACK_SKIP_IMAGES);
      U.pixelStorei(U.UNPACK_ROW_LENGTH, le.width), U.pixelStorei(U.UNPACK_IMAGE_HEIGHT, le.height), U.pixelStorei(U.UNPACK_SKIP_PIXELS, kt), U.pixelStorei(U.UNPACK_SKIP_ROWS, Gt), U.pixelStorei(U.UNPACK_SKIP_IMAGES, zt);
      const de = C.isDataArrayTexture || C.isData3DTexture, Ze = H.isDataArrayTexture || H.isData3DTexture;
      if (C.isDepthTexture) {
        const Je = Rt.get(C), Ne = Rt.get(H), Oe = Rt.get(Je.__renderTarget), ra = Rt.get(Ne.__renderTarget);
        gt.bindFramebuffer(U.READ_FRAMEBUFFER, Oe.__webglFramebuffer), gt.bindFramebuffer(U.DRAW_FRAMEBUFFER, ra.__webglFramebuffer);
        for (let fi = 0; fi < Lt; fi++)
          de && (U.framebufferTextureLayer(U.READ_FRAMEBUFFER, U.COLOR_ATTACHMENT0, Rt.get(C).__webglTexture, V, zt + fi), U.framebufferTextureLayer(U.DRAW_FRAMEBUFFER, U.COLOR_ATTACHMENT0, Rt.get(H).__webglTexture, xt, ge + fi)), U.blitFramebuffer(kt, Gt, vt, It, Zt, ae, vt, It, U.DEPTH_BUFFER_BIT, U.NEAREST);
        gt.bindFramebuffer(U.READ_FRAMEBUFFER, null), gt.bindFramebuffer(U.DRAW_FRAMEBUFFER, null);
      } else if (V !== 0 || C.isRenderTargetTexture || Rt.has(C)) {
        const Je = Rt.get(C), Ne = Rt.get(H);
        gt.bindFramebuffer(U.READ_FRAMEBUFFER, Wt), gt.bindFramebuffer(U.DRAW_FRAMEBUFFER, Pe);
        for (let Oe = 0; Oe < Lt; Oe++)
          de ? U.framebufferTextureLayer(U.READ_FRAMEBUFFER, U.COLOR_ATTACHMENT0, Je.__webglTexture, V, zt + Oe) : U.framebufferTexture2D(U.READ_FRAMEBUFFER, U.COLOR_ATTACHMENT0, U.TEXTURE_2D, Je.__webglTexture, V), Ze ? U.framebufferTextureLayer(U.DRAW_FRAMEBUFFER, U.COLOR_ATTACHMENT0, Ne.__webglTexture, xt, ge + Oe) : U.framebufferTexture2D(U.DRAW_FRAMEBUFFER, U.COLOR_ATTACHMENT0, U.TEXTURE_2D, Ne.__webglTexture, xt), V !== 0 ? U.blitFramebuffer(kt, Gt, vt, It, Zt, ae, vt, It, U.COLOR_BUFFER_BIT, U.NEAREST) : Ze ? U.copyTexSubImage3D(fe, xt, Zt, ae, ge + Oe, kt, Gt, vt, It) : U.copyTexSubImage2D(fe, xt, Zt, ae, kt, Gt, vt, It);
        gt.bindFramebuffer(U.READ_FRAMEBUFFER, null), gt.bindFramebuffer(U.DRAW_FRAMEBUFFER, null);
      } else
        Ze ? C.isDataTexture || C.isData3DTexture ? U.texSubImage3D(fe, xt, Zt, ae, ge, vt, It, Lt, ce, Xt, le.data) : H.isCompressedArrayTexture ? U.compressedTexSubImage3D(fe, xt, Zt, ae, ge, vt, It, Lt, ce, le.data) : U.texSubImage3D(fe, xt, Zt, ae, ge, vt, It, Lt, ce, Xt, le) : C.isDataTexture ? U.texSubImage2D(U.TEXTURE_2D, xt, Zt, ae, vt, It, ce, Xt, le.data) : C.isCompressedTexture ? U.compressedTexSubImage2D(U.TEXTURE_2D, xt, Zt, ae, le.width, le.height, ce, le.data) : U.texSubImage2D(U.TEXTURE_2D, xt, Zt, ae, vt, It, ce, Xt, le);
      U.pixelStorei(U.UNPACK_ROW_LENGTH, ie), U.pixelStorei(U.UNPACK_IMAGE_HEIGHT, Xe), U.pixelStorei(U.UNPACK_SKIP_PIXELS, Bi), U.pixelStorei(U.UNPACK_SKIP_ROWS, qe), U.pixelStorei(U.UNPACK_SKIP_IMAGES, Tr), xt === 0 && H.generateMipmaps && U.generateMipmap(fe), gt.unbindTexture();
    }, this.initRenderTarget = function(C) {
      Rt.get(C).__webglFramebuffer === void 0 && Bt.setupRenderTarget(C);
    }, this.initTexture = function(C) {
      C.isCubeTexture ? Bt.setTextureCube(C, 0) : C.isData3DTexture ? Bt.setTexture3D(C, 0) : C.isDataArrayTexture || C.isCompressedArrayTexture ? Bt.setTexture2DArray(C, 0) : Bt.setTexture2D(C, 0), gt.unbindTexture();
    }, this.resetState = function() {
      v = 0, x = 0, A = null, gt.reset(), Tt.reset();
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
    return En;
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
    e.drawingBufferColorSpace = re._getDrawingBufferColorSpace(t), e.unpackColorSpace = re._getUnpackColorSpace();
  }
}
function Kr(i, t = 1) {
  const e = (Math.cos(11.5 * i) + 0.448 * Math.sin(11.5 * i)) * Math.exp(-5.15 * i) * (1 - mt((i - 0.64) / 0.36)), n = (1 - i) ** 3;
  return 1 - n - t * (e - n);
}
function Jm(i, t) {
  const e = 9 * i, n = (Math.cos(e) + 0.7 * Math.sin(e)) * Math.exp(-6.3 * i), r = (1 + 10 * i) * Math.exp(-10 * i);
  return (r + t * (n - r)) * (1 - mt((i - 0.68) / 0.32));
}
function Qm(i, t, e, n, r, s, a = !1, o = 1) {
  const c = s - i.time, l = c > 0 && c < 1 / 0 ? Math.min(200, Math.max(0, 340 - c)) : 0, u = t - i.time + l;
  if (u < 0) return null;
  const d = i.letter ? Math.min(420, 236 + 0.25 * (i.end - i.time)) : Math.min(760, Math.max(490, 418 + (i.end - i.onset) * 0.42)), p = a ? 1 : Ot((u + 24) / d), f = a ? +(t >= s) : mt((t - s) / 435);
  if (f >= 1) return null;
  const g = Jm(p, o), M = o * Math.sin(11 * p) * Math.exp(-3.8 * p) * (1 - p) ** 2, _ = a ? 0 : Math.sin(Math.PI * Ot(u / Math.max(540, i.end - i.onset))) ** 2 * o, m = Math.sin(p * Math.PI) ** 2 * (1 - p) ** 2, T = i.row % 2 ? -1 : 1;
  let E = 0, b = 0, h = 0, v = 0, x = 0, A = 0, y = 1, S = 1, R = 0;
  const P = i.word % 2 ? -1 : 1;
  if (n === 12)
    b = -g * 0.39 + m * 0.44, h = -g * 76, v = -0.73 * g, A = P * 0.123 * g, y = 1 - 0.27 * g, S = 1 - 0.54 * g + 0.09 * M;
  else
    switch (n) {
      case 8:
        h = g * 231, v = -g * 0.46, A = P * 0.29 * g, y = 1 + 0.22 * g + 0.1 * M, S = 1 + 0.16 * g - 0.14 * M;
        break;
      case 9:
        E = -0.42 * g, b = P * 0.56 * g + 0.16 * m, A = P * 0.62 * g, x = -0.74 * g, y = S = 1 - 0.34 * g;
        break;
      case 10:
        x = P * 1.38 * g, v = g * 0.52, E = -P * 0.32 * g, h = -226 * g, S = 1 - 0.25 * g;
        break;
      case 11:
        E = P * 0.18 * g, b = -0.57 * g + 0.16 * Math.sin(4 * g), v = -0.58 * g, A = 0.19 * g, S = 1 - 0.41 * g, y = 1 + 0.15 * g;
        break;
      case 0:
        b = -g * 0.66 + m * 0.2, S = 1 - 0.46 * g + 0.18 * m, A = -0.12 * g;
        break;
      case 1:
        E = T * (g * 1.04 - m * 0.12), y = 1 + 0.35 * g, x = -T * 0.46 * g;
        break;
      case 2:
        v = T * 1.52 * g, b = -T * 0.42 * g, h = -144 * g;
        break;
      case 3:
        R = 1 - mt(p * 2.65), E = -0.13 * g;
        break;
      case 4:
        A = T * (-1.12 * g + 0.16 * m), b = 0.73 * g, y = S = 1 - 0.53 * g;
        break;
      case 5:
        h = 346 * g - 75 * m, x = T * 0.69 * g, y = S = 1 + 0.28 * g;
        break;
      case 6:
        y = 1 + 0.39 * g - 0.17 * m, S = 1 - 0.76 * g + 0.26 * m, b = -0.3 * g;
        break;
      case 7:
        E = -0.82 * g, b = 0.5 * Math.sin(Math.PI * g), A = 0.69 * g;
        break;
    }
  switch (r) {
    case 0:
      b += f * 0.82, A += f * 0.23;
      break;
    case 1:
      x -= f * 1.49, E -= 0.28 * f;
      break;
    case 2:
      y *= 1 + 0.29 * f, S *= 1 - f;
      break;
    case 3:
      h -= f * 360, y *= 1 - 0.55 * f, S *= 1 - 0.55 * f;
      break;
    case 4:
      A -= f * T * 0.99, b -= f * 0.74;
      break;
    case 5:
      E -= f * 1.2, b += Math.sin(f * Math.PI) * 0.28;
      break;
    case 6:
      v += f * 1.47, h += f * 155;
      break;
    case 7:
      R = Math.max(R, f), E += f * 0.14;
      break;
  }
  y *= 1 - 0.128 * M, S *= 1 + 0.165 * M, h += 42 * _ - 72 * g, x += T * (0.27 * g - 0.075 * M), v += 0.15 * M;
  const B = a ? 0 : 0.17 * m + 0.021 * _, L = i.w * y * (1 + B);
  return {
    x: i.x + e * E - L * R * 0.5,
    y: i.y + e * b,
    z: h,
    rx: v,
    ry: x,
    rz: i.rot + A,
    w: L * (1 - R),
    h: i.h * S * (1 + B),
    crop: 1 - R,
    opacity: mt(p * 5.8) * (1 - f),
    accent: B
  };
}
const K = "#fffdf3";
function Gn(i, t = i) {
  const e = document.createElement("canvas");
  return e.width = Math.ceil(i), e.height = Math.ceil(t), e.getContext("2d");
}
const jm = `
  varying vec2 v;
  void main() {
    v=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`, tg = `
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
function ka(i, t, e) {
  const n = {
    shape: { value: ["bar", "circle", "arc", "wave", "tick", "diamond", "flower", "ticket", "shard"].indexOf(e.shape) },
    pattern: {
      value: ["solid", "dots", "stripes", "grid", "check", "dash", "rays", "warp", "steps"].indexOf(e.print ?? "solid")
    },
    size: { value: new qt(e.w, e.h) },
    tint: { value: new jt(e.color) },
    ends: { value: new qt(0, 1) },
    edge: { value: e.radius ?? 0 },
    sweep: { value: (e.sweep ?? 1) * Math.PI * 2 },
    pitch: { value: e.pitch ?? 32 },
    shift: { value: 0 },
    alpha: { value: e.opacity ?? 1 }
  }, r = new rn({
    uniforms: n,
    vertexShader: jm,
    fragmentShader: tg,
    transparent: !0,
    depthTest: !1,
    depthWrite: !1
  }), s = new Me(t, r);
  i.add(s), s.renderOrder = e.z, s.position.set(e.x, e.y, e.z);
  const a = e.shape === "arc" || e.shape === "bar" || e.shape === "wave";
  return {
    mesh: s,
    animate(o, c, l, u, d, p = 0, f = 0, g = 0) {
      const M = e.delay < 0, _ = Ot(M ? (o + e.delay) / 0.49 : (c - e.delay) / 0.29), m = mt((l - (M ? 0.25 : 0.015) + Math.max(0, e.delay) * 0.11) / (M ? 0.55 : 0.43));
      if (s.visible = _ > 0 && m < 1, !s.visible) return;
      const T = mt(_), E = Kr(_, 0.52), b = g * Math.exp(-((e.x - p) ** 2 + (e.y - f) ** 2) / 33e4);
      n.alpha.value = e.opacity ?? 1, s.position.z = e.z + b * 68, s.rotation.x = 0.065 * Math.sin(u * 0.7 + e.angle) * (1 + b), s.position.x = e.x + (e.x - p) * 0.058 * b, s.position.y = e.y + (e.y - f) * 0.074 * b;
      const h = a ? 1 : E * (1 - m) * (1 + d * (M ? 0.022 : 0.075) + b * 0.095), v = e.shape === "bar" && e.h < 165 ? Ot(_ * 2) * (1 - m) : 1;
      s.scale.set(e.w * h, e.h * h * v * (a ? 1 + b * 0.14 : 1), 1), s.rotation.z = e.angle + (e.spin ?? 0) * u + (e.shape === "arc" ? -0.52 * (1 - T) + 0.65 * m : 0), a && n.ends.value.set(m, T), n.shift.value = (e.speed ?? 0) * u + b * 12;
    },
    dispose() {
      r.dispose(), i.remove(s);
    }
  };
}
const { cos: er, sin: Dn, PI: $l } = Math, eg = 2 * $l;
function Jo(i) {
  i.lineCap = "round", i.lineJoin = "round";
  const t = (o, c, l = 0) => {
    const u = new Path2D(o);
    l ? (i.strokeStyle = c, i.lineWidth = l, i.stroke(u)) : (i.fillStyle = c, i.fill(u));
  };
  return { path: t, box: (o, c, l, u, d, p, f = 0) => {
    i.beginPath(), i.roundRect(o, c, l, u, d), f ? (i.lineWidth = f, i.strokeStyle = p, i.stroke()) : (i.fillStyle = p, i.fill());
  }, orb: (o, c, l, u, d = 0, p = 0, f = eg) => {
    i.beginPath(), i.arc(o, c, l, p, f), d ? (i.strokeStyle = u, i.lineWidth = d, i.stroke()) : (i.fillStyle = u, i.fill());
  }, fade: (o, c, l, u, ...d) => {
    const p = i.createLinearGradient(o, c, o + l, c + u);
    return d.forEach((f, g) => p.addColorStop(g / (d.length - 1), f)), p;
  }, star: (o, c, l, u) => {
    i.save(), i.translate(o, c), i.scale(l, l), t("M0 -1 Q.09 -.09 1 0 Q.09 .09 0 1 Q-.09 .09 -1 0 Q-.09 -.09 0 -1", u), i.restore();
  }, turn: (o, c, l, u) => {
    i.save(), i.translate(o, c), i.rotate(l), u(), i.restore();
  } };
}
function ng(i, t) {
  const e = Gn(1440, 936);
  e.scale(0.72, 0.72), e.translate(1e3, 650);
  const { box: n, path: r, orb: s, fade: a, star: o, turn: c } = Jo(e), [l, u, d, p, f, g, M, _, m] = t, T = [u, d, p, f, K];
  function E(h, v, x) {
    for (let A = -670; A < 700; A += h)
      for (let y = -1040; y < 1100; y += h) s(y + A % 2 * h * 0.5, A, v, x);
  }
  const b = (...h) => n(-1050, -710, 2100, 1420, 0, a(-400, -620, 680, 1250, ...h));
  switch (i) {
    case 24:
      b(p, u, d), E(55, 6, "#ffffff85"), c(0, 0, -0.108, () => {
        n(-827, -416, 1654, 866, 38, g + "5c"), n(-830, -435, 1660, 867, 34, K);
        for (let h = 0; h < 35; h++)
          for (const v of [-409, 380])
            c(-786 + 46 * h, v, -0.46, () => n(-11, 0, 25, 32, 3, h % 2 ? p : M + "a8"));
        n(-808, -355, 1616, 706, 27, a(0, -372, 0, 734, l, K, l));
        for (const h of [79, 93, 116]) s(654, -224, h, _ + "a9", 5);
        for (let h = 0; h < 4; h++) r("M363 " + (-252 + 17 * h) + " q52 -16 104 0 t104 0 t104 0", _ + "85", 5);
        o(659, -230, 51, M + "a1");
        for (let h = 0; h < 3; h++) n(-745, 172 + h * 36, 257 - h * 46, 6, 2, f + "a6");
      });
      break;
    case 25:
      b(d, l, p);
      for (let h = 0; h < 12; h++)
        c(-996 + h * 193, -40 + Dn(h * 2.1) * 461, Dn(h) * 0.2, () => {
          n(-156, -93, 312, 186, 71, T[h % 4] + "95"), r("M-64 80 q-5 37 -43 56 q82 -9 103 -56", T[h % 4] + "95");
          for (let v = -1; v <= 1; v++) s(v * 63, 0, 16, "#ffffffba");
        });
      break;
    case 26:
      b(p, l, d), c(0, 0, -0.102, () => {
        for (let h = 0; h < 17; h++) {
          const v = -1090 + 136 * h;
          n(v, -799, 128, 1210, 28, a(v, 0, 130, 0, K, l, K)), n(v, 388, 128, 24, 11, f + "95"), [2, 6].includes(h % 7) || n(v + 89, -791, 87, 656, 31, a(v, 0, 174, 0, g, f, _));
        }
        n(-1210, 456, 2420, 23, 7, K);
      });
      break;
    case 27:
      b(u, l, f), E(47, 5, "#ffffff88");
      for (const h of [1, -1])
        e.save(), e.scale(h, 1), r(
          "M-23 18 C301 72 273 464 867 306 L734 453 L834 566 C336 574 255 186 -23 18",
          a(32, 0, 772, 530, _, f, K, d, M)
        ), r("M0 6 C439 -516 813 -536 728 -65 C650 212 309 114 0 6 Z", a(-20, -280, 737, 457, M, u, K, u, M)), r("M59 3 Q683 -192 718 -43 C635 189 325 103 59 3", a(0, -67, 48, 219, f, g, u)), r("M86 -64 Q556 -460 671 -256", K, 12), e.restore();
      n(-117, -124, 234, 249, 81, a(-96, 0, 212, 0, f, K, u, _));
      break;
    case 28:
      b(d, l, p), E(32, 3, "#ffffffbe"), c(283, -5, 0.077, () => {
        n(-650, -488, 1304, 998, 53, g + "73"), n(-650, -503, 1304, 990, 53, K), n(-625, -477, 1255, 941, 40, a(0, -470, 0, 948, p, l, u));
        for (let h = 0; h < 46; h++) n(312 + h * 5, 334, 1 + h % 3, 69, 1, g + "9a");
        for (let h = 0; h < 4; h++) s(487 - h * 74, -367, 24, T[h]);
      });
      break;
    case 29:
      b(f, d, l);
      for (let h = 0; h < 21; h++) {
        const v = (h - 10) * 104, x = 114 + 242 * (1 + er(h * 1.35));
        n(v, -675, 5, x, 2, K), s(v, -675 + x, 15, K), o(v, -621 + x, 38, K);
        for (let A = 0; A < 3; A++) s(v, 530 - A * 57 + er(h) * 54, 24 - A * 6, T[(h + A) % 5]);
      }
      break;
    case 30:
      b(p, d, u), c(0, 0, 0.18, () => {
        for (let h = -14; h < 15; h++)
          n(-1320, h * 83, 2640, 4, 0, "#ffffff96"), n(h * 83, -890, 4, 1780, 0, "#ffffff96");
      });
      for (let h = 0; h < 4; h++)
        c(h % 2 ? 723 : -710, h < 2 ? -404 : 416, h % 2 ? -0.42 : 0.5, () => {
          n(-244, -95, 488, 190, 9, f + "a0");
          for (let v = 0; v < 10; v++) n(-216 + v * 46, -77, 29, 19, 6, K);
          for (let v = 0; v < 5; v++) n(-214 + v * 91, -39, 80, 109, 7, T[v]);
        });
      break;
    case 31:
      b(u, p, f);
      for (let h = 0; h < 46; h++) {
        const v = 1074 * Dn(h * 17), x = 644 * er(h * 2.3), A = 19 + 69 * (1 + er(h * 4.7));
        s(v, x, A, a(v - A, x - A, 2 * A, 2 * A, "#ffffffbd", l + "22", T[h % 4] + "82", "#fffffff0")), s(v, x, A, K + "99", 3), s(v, x, A * 0.78, K, Math.max(3, 0.064 * A), 3.78, 4.54);
      }
      break;
    case 32:
      b(f, u, d), c(0, 0, -0.26, () => {
        for (let h = 0; h < 28; h++) {
          const v = 865 * Dn(h * 3.9), x = (h - 14) * 61;
          n(v - 842, x, 843, 13 + h % 4 * 11, 26, a(v - 808, 0, 800, 0, "#ffffff00", T[h % 5], K)), o(v, x + 14, 39 + h % 4 * 18, K);
        }
      });
      break;
    case 33:
      b(p, f, u), E(59, 5, "#ffffffb4");
      for (const h of [-1, 1]) {
        e.save(), e.scale(h, 1);
        for (let v = 4; v >= 0; v--)
          c(0, 16 * v, 0, () => {
            const x = "M0 -351 Q311 -522 821 -403 L821 393 Q330 295 0 454 Z";
            r(x, v ? v === 4 ? g : T[v] : a(0, 0, 820, 0, f, K, l, K)), r(x, K, 5);
          });
        for (let v = 0; v < 9; v++) r("M58 " + (-229 + v * 72) + " q363 -108 688 -17", f + "77", 3);
        r("M584 -437 L668 -427 L668 -234 L625 -282 L584 -242 Z", M), e.restore();
      }
      break;
    case 34:
      b(p, K, d);
      for (let h = 0; h < 2; h++) {
        const v = h ? 359 : -345;
        e.save(), e.translate(0, v), e.scale(1, h ? -1 : 1);
        for (let x = 0; x < 2; x++) {
          const A = a(0, -300, 0, 490, h ? d : u, x ? K : f, x ? K : _);
          n(-1100, -410, 2200, 413, 0, A);
          for (let y = -10; y <= 10; y++)
            n(y * 115 - 62, -165, 124, 235 + 79 * (1 + Dn(y * 2.25)) - (x ? 39 : 0), 62, A);
        }
        for (let x = 0; x < 19; x++)
          c((x - 9) * 112, -43 + 84 * Dn(x * 2), x * 1.47, () => n(-32, -10, 64, 20, 10, T[x % 4]));
        e.restore();
      }
      break;
    case 35:
      b(g, f, p);
      for (let h = -3; h <= 3; h++)
        r("M" + h * 300 + " -660 l-301 941 h602 Z", a(0, -560, 0, 882, "#ffffffc4", "#ffffff04"));
      for (let h = 0; h < 8; h++) {
        const v = 42 + 18 * 1.64 ** h, x = (v - 42) * 0.64, A = (v + 16) * 0.62;
        for (let y = -32; y < 32; y++)
          r(
            "M" + y * A + " " + v + " h" + A + " L" + (y + 1) * (A + x * 0.62) + " " + (v + x) + " h" + (-A - x * 0.62) + "Z",
            (y + h) % 2 ? K + "b3" : f + "68"
          );
      }
      break;
    case 36:
      b(p, l, d);
      for (const h of [-1, 1]) r("M-506 -31 L" + (-506 + h * 321) + " 661", K, 49);
      for (let h = 0; h < 13; h++) s(h * 172 - 1e3, 667, 161 + 88 * Dn(2 * h), K);
      break;
    case 37:
      b(d, u, f);
      for (let h = 0; h < 6; h++)
        c(0, 43, 0, () => {
          const v = 1.67 - h * 0.178;
          e.scale(v, v), r(
            "M0 372 C-117 251 -590 -13 -368 -254 C-225 -404 -68 -294 0 -166 C59 -300 227 -405 368 -254 C590 -13 124 247 0 372",
            h % 2 ? K + "7a" : M + "65",
            32
          );
        });
      for (let h = -1200; h < 1100; h += 494) r("M" + h + " 28 h115 l63 -148 65 283 77 -201 43 66 h131", K, 9);
      break;
    case 38:
      for (let h = -7; h < 7; h++) {
        const v = h * 178;
        n(v, -712, 180, 1424, 0, a(v, 0, 181, 0, T[(h + 10) % 4], K, T[(h + 9) % 4])), r("M" + v + " -655 l178 420 v-420 Z", "#ffffffb2"), r("M" + v + " 655 l178 -420 v420 Z", g + "40"), o(v + 90, 416 * er(h * $l), 52, K);
      }
      break;
    case 39:
      b(m, g, f, u);
      for (let h = 0; h < 168; h++) o(999 * Dn(428.1 * h), 639 * er(h * 4.23), h % 9 ? 4 + h % 7 : 36, K);
      for (let h = 0; h < 4; h++)
        c(
          460 + 146 * h,
          -373 + h * 48,
          -0.41,
          () => n(-412, -5, 414, 10, 6, a(-410, 0, 410, 0, "#ffffff00", K))
        );
      e.save(), e.translate(-524, -235), e.rotate(-0.4), r("M45 -181 A192 192 0 1 0 182 77 A167 167 0 0 1 45 -181", "#fff1b7"), e.restore();
      for (let h = 0; h < 12; h++) s(-1054 + h * 201, 651 + Dn(h * 1.48) * 63, 183, T[h % 5] + "c8");
      break;
  }
  return e.canvas;
}
const { cos: Ha, sin: ln, PI: hn, max: Ir, min: Ga } = Math;
function ig(i, t) {
  const e = Gn(936), { orb: n, turn: r, box: s, fade: a, star: o } = Jo(e);
  if (e.translate(468, 468), i === 28) {
    n(0, 0, 450, a(-341, -370, 710, 746, t[8], t[5], t[4], t[8], t[5]));
    for (let c = 0; c < 32; c++) n(0, 0, 180 + c * 8, K + "60", c % 4 ? 1 : 4);
    for (const c of [0, hn])
      e.beginPath(), e.moveTo(0, 0), e.arc(0, 0, 449, c, c + 0.44), e.fillStyle = "#ffffff52", e.fill();
    n(0, 0, 164, t[2]), n(0, 0, 144, K, 5), n(0, 0, 29, K), o(-22, -79, 43, K);
  } else {
    for (const c of [221, 362, 400]) n(0, 0, c, K, 16);
    n(0, 0, 379, t[7], 13);
    for (let c = 0; c < 12; c++)
      r(0, 0, c * hn / 6, () => {
        s(-7, 0, 14, 396, 7, K), n(0, 390, 56, t[1 + c % 4]), n(0, 390, 51, K, 8), o(0, 390, 35, K);
      });
    n(0, 0, 63, t[6]), o(0, 0, 45, K);
  }
  return e.canvas;
}
function rg(i, t, e, n) {
  const r = Gn(Math.min(3072, Math.max(88, Math.round(280 * n))), 280), { box: s, path: a, orb: o, fade: c, star: l, turn: u } = Jo(r), d = r.canvas.width, p = t[e % 4 + 1], f = t[5], g = c(0, 0, d, 280, K, p, t[2], K);
  switch (i) {
    case 25: {
      s(12, 18, d - 24, 209, 84, f + "88"), s(12, 7, d - 24, 209, 84, K), s(22, 17, d - 44, 188, 76, g);
      const M = e % 2 ? d * 0.77 : d * 0.23;
      r.translate(M, 186), r.scale(e % 2 ? -1 : 1, 1), a("M-24 0 Q-15 41 -54 80 Q30 62 66 0", K);
      break;
    }
    case 26:
      s(6, 19, d - 12, 257, 23, f), s(6, 4, d - 12, 253, 23, K), s(14, 16, d - 28, 203, 17, g), s(d * 0.32, 231, d * 0.36, 8, 4, p);
      break;
    case 29:
      s(12, 7, d - 24, 266, 72, K), s(20, 15, d - 40, 250, 63, g), o(d / 2, 25, 10, f);
      break;
    case 30:
      s(8, 29, d - 16, 247, 9, f + "69"), s(7, 21, d - 16, 246, 8, K), s(21, 37, d - 44, 186, 4, g), u(d * 0.48, 23, e % 2 ? -0.089 : 0.11, () => s(-77, -18, 154, 36, 3, t[3] + "db"));
      for (let M = 0; M < 3; M++) l(d * 0.5 + (M - 1) * 32, 245, 13, t[6]);
      break;
    case 31:
      r.translate(d / 2, 140), r.scale(d / 280, 1), o(0, 0, 133, c(-63, -127, 172, 269, "#ffffffeb", p + "a1", K + "6d", t[4] + "db", K)), o(0, 0, 132, K, 6), o(0, 0, 115, K, 10, 3.7, 4.34), o(-24, -112, 8, K);
      break;
    case 38:
      s(6, 6, d - 12, 268, 36, g), s(12, 12, d - 24, 256, 30, K, 8);
      break;
  }
  return r.canvas;
}
function sg(i, t, e, n, r, s, a, o) {
  const c = s(ng(i, r), -440), l = c.material.map;
  l.wrapS = l.wrapT = Hs, l.offset.set(-0.27, -0.27), l.repeat.set(1.54, 1.54);
  const u = i === 28 || i === 36 ? s(ig(i, r), -297) : null, d = i === 25 || i === 30, p = [];
  if ([25, 26, 29, 30, 31, 38].includes(i))
    for (const T of t) {
      const E = p.at(-1);
      E && E[0].row === T.row && (d || T.word === E[0].word) ? E.push(T) : p.push([T]);
    }
  const f = p.slice(0, 30).map((T, E) => {
    const b = T[0], h = T.at(-1), v = (h.x + h.advance / 2 + b.x - b.advance / 2) / 2, x = (b.y + h.y) / 2, A = b.rot, y = (h.x - b.x + (b.advance + h.advance) * 0.5) / Ir(0.8, Ha(A)), S = Ir(...T.map((L) => L.h)), R = y + n * (d ? 1.12 : i === 31 ? 0.88 : 0.58), P = S * (d ? 1.27 : i === 31 ? 1.18 : 1.05), B = s(rg(i, r, E, R / P), 142 + E * 0.01);
    return { first: b, set: T, x: v, y: x, rot: A, w: R, height: P, mesh: B };
  }), g = f.filter((T) => i === 29 && T.first.row % 8 === 0).map((T) => ({ p: T, cord: o.make(a, "strand", K, 102) })), M = [24, 27, 32, 33, 34, 37, 39].includes(i) ? Array.from(
    { length: 13 },
    (T, E) => o.make(a, E === 0 ? "star" : "pearl", E === 0 ? r[6] : E % 3 ? K : r[2], 107 + E)
  ) : [], _ = t.filter((T, E) => E === 0 || T.onset !== t[E - 1].onset), m = i === 35 ? t.map((T) => {
    const E = new Me(
      T.mesh.geometry,
      new Li({
        map: T.mesh.material.map,
        transparent: !0,
        depthTest: !1,
        depthWrite: !1,
        color: r[3]
      })
    );
    return E.renderOrder = 105, T.mesh.parent.add(E), E;
  }) : [];
  return {
    animate(T, E, b, h, v, x, A, y) {
      const S = x * (b ? mt(h * 1.94) * (1 - mt((v - 0.26) / 0.66)) : 1), R = 1.24 * (1 + 0.019 * A + 0.016 * y);
      if (c.position.set(16 * ln(E * 0.62), 12 * ln(E * 0.81), -318), c.scale.set(e * 1.31 * 1.54 * R, 1320 * 1.54 * R, 1), c.rotation.set(
        b * 0.043 * Ha(E * 0.51),
        0.043 * ln(E * 0.38),
        0.017 * ln(E * 0.66)
      ), c.material.opacity = S * (i === 39 ? 1 : 0.93), u) {
        const P = b ? Kr(Ot((h - 0.16) * 1.54), 0.53) : 1, B = (i === 28 ? 1012 : 948) * Ga(1, Math.sqrt(e / 1470)) * P * (1 + A * 0.071);
        u.position.set(-e * (i === 28 ? 0.453 : 0.372), i === 28 ? 0 : 19, -202), u.rotation.z = (i === 28 ? -0.76 : 0.24) * E + A * 0.086, u.scale.set(B, B, 1), u.material.opacity = S;
      }
      for (const [P, { first: B, set: L, x: N, y: O, rot: Y, w: D, height: k, mesh: F }] of f.entries()) {
        const z = T - B.onset, W = b ? Ot((z + 67) / 425) : +(z >= 0), ot = b ? mt((v - 0.034 * (P % 4)) / 0.58) : 0;
        if (F.visible = W > 0 && ot < 1, !F.visible) continue;
        let Et = 0;
        for (const tt of L) Et = Ir(Et, ln(hn * Ot((T - tt.onset) / 437)));
        const At = Kr(W, 0.72) * (1 - ot), J = b * Et, nt = (B.depth + L[L.length - 1].depth) * 0.5 - 36, ft = 1 - nt / 1292, Ft = i === 30 ? -0.034 * k : i === 25 ? -0.092 * k : i === 26 ? -0.111 * k : 0;
        F.position.set(
          N * ft,
          (O + Ft + n * ((i === 26 ? -0.21 : 0.046) * J - (1 - At) * 0.29)) * ft,
          nt
        ), F.rotation.set(
          (1 - At) * (i === 30 ? -1.3 : 0.57),
          i === 38 ? (P % 2 ? 1 : -1) * (0.36 + 0.55 * (1 - At)) : 0,
          Y + (1 - At) * (P % 2 ? 0.18 : -0.18)
        ), F.scale.set(D * ft * At, k * ft * At * (1 + J * 0.06), 1), F.material.opacity = x * mt(W * 3);
      }
      if (g.forEach(({ p: P, cord: B }) => {
        const L = P.mesh.position.y + P.height * 0.4;
        B.visible = P.mesh.visible, B.position.set(P.mesh.position.x, (L + 812) / 2, P.mesh.position.z - 7), B.scale.set(8, Ir(1, (812 - L) / 2), 8), B.material.uniforms.alpha.value = P.mesh.material.opacity;
      }), M.length) {
        let P = 0;
        for (const L of _) P += mt((T - L.onset) / Ir(315, Ga(840, L.end - L.onset)));
        const B = b ? P / _.length : 1;
        M.forEach((L, N) => {
          const O = Ot(B - 0.018 * N), Y = ln(O * 2 * hn);
          let D = e * 0.87 * (O - 0.5), k = 316 + 87 * Y;
          switch (i) {
            case 24:
              k = 297 + D * 0.105 + 53 * ln(3 * hn * O);
              break;
            case 27:
              D = e * 0.372 * Y, k = 209 * ln(4 * hn * O);
              break;
            case 32:
              k = D * 0.266 - 271;
              break;
            case 33:
              k = -242 + 86 * ln(O * hn * 2) ** 2;
              break;
            case 34:
              k = 284 + 53 * ln(9 * hn * O);
              break;
            case 37:
              k = -280 + 104 * ln(8 * hn * O) ** 7;
              break;
            case 39:
              D = -D, k = 388 + D * 0.19 - 73 * Y;
              break;
          }
          const F = 37 * Ha(O * hn * 3);
          L.visible = O > 0, L.position.set(D, k, F), L.scale.setScalar((N ? 18 - N * 0.88 : 56) * Ga(1, e / 1150) * (1 + 0.23 * A)), L.rotation.set(0.32, E, hn * 2 * O), L.material.uniforms.alpha.value = S * (1 - N * 0.049);
        });
      }
      m.forEach((P, B) => {
        const L = t[B].mesh;
        P.visible = L.visible, P.visible && (P.position.set(L.position.x, -326 - L.position.y * 0.42, L.position.z - 68), P.rotation.set(-L.rotation.x, L.rotation.y, -L.rotation.z), P.scale.set(L.scale.x, -L.scale.y * 0.42, 1), P.material.opacity = L.material.opacity * 0.42);
      });
    },
    dispose() {
      for (const T of m) T.material.dispose();
      for (const T of M) T.material.dispose();
      for (const T of g) T.cord.material.dispose();
    }
  };
}
const ei = 24, Xs = [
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
], Mi = ei + Xs.length + 1;
function ag(i, t) {
  const e = t.length > 11, n = /[a-zA-Z]/.test(t);
  return i === 29 ? n || e ? -0.72 : 0.55 : [25, 30, 33, 38].includes(i) ? t.length >= 5 ? 0.22 : -0.33 : [26, 31, 35, 36].includes(i) ? e ? -0.26 : 0.26 : 0;
}
function og(i, t, e, n) {
  const r = e < 890, s = t === 29 && i.length >= 2 && i.length <= 18 && i.every((S) => S.w <= 1.24 && !/[a-zA-Z]/.test(S.text)), a = i.at(-1).word + 1, { min: o, max: c, sin: l, cos: u, abs: d, PI: p } = Math, f = [], g = [25, 26, 29, 30, 31, 38, 40, 42, 43].includes(t), M = i.find((S) => S.mark.key || S.mark.held)?.word ?? Math.floor((a - 1) * 0.5);
  for (const S of i) {
    const R = S.word;
    let P = 1;
    t === 24 && (P = R === 0 ? 1.28 : 0.94), (t === 27 || t === 37) && (P = R === M ? 1.41 : 0.86), t === 28 && (P = R === 0 ? 1.32 : 0.91), t === 31 && (P = 1 + 0.14 * u(R * 2.6)), t === 32 && (P = 0.78 + 0.52 * (R + 1) / a), t === 34 && (P = R === a - 1 ? 1.25 : 0.92), t === 39 && (P = R === M ? 1.26 : 1), t === 40 && (P = 0.84 + 0.33 * (R + 1) / a), t === 41 && (P = R === M ? 1.29 : 0.93), t === 42 && (P = 1.23 - 0.42 * R / a), t === 43 && (P = R === M ? 1.32 : 0.96), t === 44 && (P = 1 + 0.16 * l(R * 1.77)), t === 45 && (P = a < 2 ? 1 : 1.38 - 0.59 * Math.abs(2 * R / (a - 1) - 1)), S.scale = o(s ? 1.12 : 1.45, S.scale * P), S.span = S.w * S.scale, g && S.time === S.onset && (S.space += t === 31 ? 0.62 : 0.33), (t === 38 || t === 26) && (S.space += 0.105);
  }
  if (s) {
    const S = [], R = r ? 5 : 3;
    let P = [];
    for (let B = 0; B < i.length; ) {
      let L = B + 1;
      for (; L < i.length && i[L].onset === i[B].onset; ) L++;
      const N = i.slice(B, L);
      for (P.length && P.length + N.length > R && (S.push(P), P = []); N.length > R; ) S.push(N.splice(0, R));
      P.push(...N), B = L;
    }
    P.length && S.push(P), S.forEach(
      (B, L) => B.forEach((N, O) => {
        const Y = ((S.length - 1) / 2 - L) * 1.75, D = ((B.length - 1) / 2 - O) * 1.55 + 0.31 * u(L * 2.64);
        f.push({ g: N, x: Y, y: D, row: L * 8 + O, rot: 0.035 * l(L * 2 + O), z: 54 * u(2 * L) });
      })
    );
  } else {
    const S = (k) => k.reduce((F, z, W) => F + z.span + (W ? z.space : 0), 0), R = (t === 30 || t === 33) && !r && a >= 2 && S(i) < 16, P = [24, 25, 28, 30, 33, 34, 38, 40, 42, 43].includes(t) && a > 1 && S(i) > 3.2, B = S(i), L = r ? 4.85 : [26, 31, 32, 35, 36, 37, 41, 44, 45].includes(t) ? 11.4 : 8, N = R ? 2 : o(r ? 5 : 4, c(P ? 2 : 1, Math.ceil(B / L))), O = [];
    let Y = 0;
    for (let k = 0; k < N && Y < i.length; k++) {
      const F = i.slice(Y);
      if (k === N - 1) {
        O.push(F);
        break;
      }
      const z = S(F) / (N - k);
      let W = 0, ot = 1 / 0, Et = 0;
      for (let At = 0; At < F.length - 1; At++) {
        const J = F[At];
        if (Et += J.span + (At ? J.space : 0), /^[!！?？，。,、.」]/.test(F[At + 1].text)) continue;
        const nt = d(Et - z) + (J.onset === F[At + 1].onset ? 1.5 : 0);
        if (nt < ot && (ot = nt, W = At + 1), Et > z + 2) break;
      }
      if (!W) {
        O.push(F);
        break;
      }
      O.push(F.slice(0, W)), Y += W;
    }
    const D = O.map(S);
    O.forEach((k, F) => {
      const z = F % 2 ? 1 : -1, W = O.length, ot = [25, 30, 31, 38, 40, 42, 43, 44].includes(t) ? 2.23 : 1.89;
      let Et = ((W - 1) * 0.5 - F) * ot, At = 0, J = 0;
      t === 24 && (J = 0.108), t === 25 && (At = z * 1.41, J = -z * 0.065), t === 28 && (At = D[F] * 0.5, J = -0.077), t === 32 && (At = z * 0.68, J = 0.26), t === 34 && (At = -D[F] * 0.5, J = 0.02), t === 38 && (J = 0.13 * z, At = z * 0.75), t === 40 && (At = -z * 1.41, J = Math.min(0.21, 1 / D[F])), t === 42 && (At = z * 1.32, J = -Math.min(0.18, 0.85 / D[F])), t === 43 && (At = z * 0.58, J = z * Math.min(0.19, 0.91 / D[F])), R && W === 2 && (At = z * (D[1 - F] / 2 + 0.68), Et = t === 30 ? -z * 0.63 : 0, J = t === 30 ? -z * 0.14 : z * 0.115);
      let nt = -D[F] / 2;
      k.forEach((ft, Ft) => {
        Ft && (nt += ft.space);
        const tt = nt + ft.span * 0.5, j = 2 * tt / D[F], bt = ft.word;
        nt += ft.span;
        let U = 0, St = 0, it = z * 32;
        switch (t) {
          case 40:
            U = 0.17 * l(bt * 2.46), it = z * 104 + j * 67;
            break;
          case 41:
            U = 0.96 * j * j + 0.26 * j, St = 0.42 * j + 0.07, it = 107 - 292 * j * j;
            break;
          case 42:
            U = 0.31 * u(j * 3.5), St = -0.18 * l(j * 3.5), it = -j * 132 - z * 58;
            break;
          case 43:
            U = -z * 0.48 * j * j, St = -z * 0.29 * j, it = z * 117 * u(j * 2.1);
            break;
          case 44:
            U = 0.48 * l(3.67 * j + 0.5), St = 0.296 * u(j * 3.67 + 0.5), it = -163 * u(3.67 * j + 0.5);
            break;
          case 45:
            U = 0.32 * u(j * p) + 0.14 * l(bt * 3), St = -0.186 * l(j * p), it = 212 * u(j * p);
            break;
          case 25:
            it = z * 75;
            break;
          case 26:
            U = bt % 2 ? 0.36 : -0.29, St = 0.07 * l(bt * 3.7), it = bt % 2 ? 74 : -67;
            break;
          case 27:
            U = 0.46 * j * j, St = 0.23 * j, it = 103 * u(j * p);
            break;
          case 28:
            it = 97 * j;
            break;
          case 29:
            U = 0.49 * u(bt * 2.5), it = 76 * l(bt * 1.7);
            break;
          case 30:
            it = z * 82;
            break;
          case 31:
            U = 0.51 * l(bt * 2.32 + 0.6), St = 0.153 * u(bt * 2.32 + 0.6), it = 93 * l(bt * 3.8);
            break;
          case 32:
            it = j * 147;
            break;
          case 33:
            it = -z * j * 94;
            break;
          case 35:
            U = 0.11 * l(bt * 2.8), it = -d(j) * 102;
            break;
          case 36:
            U = 0.49 - 1.13 * j * j, St = -0.41 * j, it = -139 * j * j;
            break;
          case 37:
            U = 0.35 * l(bt * 2.62), St = 0.09 * u(bt * 2.62), it = bt === M ? 112 : -37;
            break;
          case 38:
            U = (bt % 2 ? 1 : -1) * 0.125, St = 0.12 * u(bt * p), it = 83 * u(bt * p);
            break;
          case 39:
            U = 0.46 * l(j * 2.4), St = 0.185 * u(j * 2.4), it = 93 * l(j * 2.4);
            break;
        }
        W > 1 && !R && (U *= 0.51, St *= 0.59), f.push({ g: ft, x: At + tt * u(J), y: Et + tt * l(J) + U, rot: St + J, z: it, row: F });
      });
    });
  }
  let _ = 1 / 0, m = -1 / 0, T = -1 / 0, E = 1 / 0;
  for (const { g: S, x: R, y: P, rot: B } of f) {
    const L = S.span * 0.5 + 0.1 + d(l(B)) * S.scale * 0.48, N = 0.61 * S.scale + d(l(B)) * S.span * 0.5;
    _ = o(_, R - L), m = c(m, R + L), T = c(T, P + N), E = o(E, P - N);
  }
  const b = t === 28 ? 0.61 : t === 30 ? 0.635 : t === 33 ? 0.68 : g ? 0.645 : 0.684, h = t === 35 ? 369 : t === 30 ? 435 : n ? 484 : 548, v = o(328, e * (r ? 0.7 : b) / (m - _), h / (T - E)), x = r ? 0 : e * (t === 28 ? 0.094 : t === 36 ? 0.035 : t === 39 ? 0.042 : 0), A = (n ? 44 : 0) + (t === 35 ? 74 : t === 34 ? -48 : t === 39 ? -18 : 0);
  return { glyphs: f.map(({ g: S, x: R, y: P, rot: B, z: L, row: N }) => ({
    text: S.text,
    word: S.word,
    row: N,
    mark: S.mark,
    image: S.image,
    time: S.time,
    onset: S.onset,
    end: S.end,
    advance: S.span * v,
    x: (R - (_ + m) / 2) * v + x,
    y: (P - (T + E) / 2) * v + A,
    rot: B,
    depth: L,
    w: (S.w + S.pad) * S.scale * v,
    h: S.h * S.scale * v
  })), em: v, bottom: A - (T - E) * v / 2 };
}
const { sin: He, cos: Qn, PI: en } = Math, ni = 34, Zr = 35, qs = 36, dr = 37, kr = 38, Hr = 39, ir = 40, sl = (i) => i >= ni && i < ir;
function cg(i, t) {
  const e = 0.37 + 0.63 * mt((t - 830) / 1410);
  return [
    [0, -5300, -90],
    [0.42, -4910, -590],
    [0, -5650, -300],
    [0.12, -4650, 80],
    [0.82, -5860, -1090],
    [0.19, -5090, -410]
  ][i - ni].map((n) => n * e);
}
function Kl(i, t) {
  const e = Ot((t - 0.105) / 0.815);
  if (i === dr) return 0.36 * mt(e / 0.54) + 0.64 * mt((e - 0.45) / 0.55);
  const n = e * (0.59 + 0.41 * e);
  return n * n * (3 - 2 * n);
}
function Zl(i, t, e, n) {
  const r = He(en * e), s = He(2 * en * e), a = t * n;
  switch (i) {
    case Zr:
      return { x: a * 0.27 * s, z: -220 * r };
    case qs:
      return { x: a * 0.24 * r * Qn(2 * en * e), z: 390 * r * s };
    case dr:
      return { x: a * 0.14 * s, z: 159 * s };
    case kr:
      return { x: -a * 0.23 * r, z: 270 * r };
    case Hr:
      return { x: a * 0.16 * s, z: -315 * r };
    default:
      return { x: 0, z: 0 };
  }
}
function lg(i, t, e, n) {
  const r = Kl(i, e), s = He(en * r), a = He(2 * en * r), o = He(en * Ot(e / 0.29)) ** 2, c = He(en * Ot((e - 0.02) / 0.91)) ** 2, l = Zl(i, t, r, n), u = i === qs ? 1.23 * s : i === Hr ? 0.92 * a : i === Zr ? -0.44 * a : i === kr ? -0.58 * s : i === dr ? 0.24 * a : 0.078 * a, d = i === Hr ? 0.64 * a : i === dr ? 0.15 * He(4 * en * r) * s : 0.19 * s;
  return {
    ...l,
    u: r,
    bank: t * u,
    y: 88 * o,
    tilt: 0.38 * c + d - 0.08 * o,
    swivel: t * (i === qs ? 0.36 * a : i === Zr ? 0.32 * s : i === kr ? -0.35 * s : 0.045 * a),
    free: 1 - c,
    pull: -84 * o + (i === Hr ? 291 : 105) * s,
    wide: (i === ni ? 33 : i === kr ? 36 : 26) * c - 3 * o
  };
}
function ug(i, t, e, n, r, s, a, o, c, l, u, d, p, f, g) {
  const M = Math.max(0.54, Math.min(1.15, Math.sqrt(s / 1590))), _ = a[5];
  function m(h) {
    const v = Zl(i, t, h, s);
    return { x: e * h + v.x, y: n * h, z: r * h + v.z };
  }
  const T = Math.max(4, Math.min(13, Math.round(-n / 670))), E = i === qs, b = i === kr;
  for (let h = 0; h < T; h++) {
    const v = (h + 0.5) / T, { x, y: A, z: y } = m(v), S = h % 2 ? 1 : -1, R = v * en * 2 * t, P = M * (716 + 92 * Qn(2.5 * h)), B = a[h % 5], L = a[(h + 2) % 5], N = 27 * He(o * 1.13 + h);
    if ((E || i === ni || h % 3 === 1) && (l(B, x, A, y + 54, P * 1.34, P * 0.89, P, en / 2 + 0.16 * He(R), 0.17 * S, 0.35 * R), l(_, x, A - 68, y + 54, P * 1.26, P * 0.83, P * 0.39, en / 2 + 0.16 * He(R), 0.17 * S, 0.35 * R)), h % 2 === 0 || i === Hr) {
      const O = x - S * P * 0.61;
      u(
        L,
        O,
        A + N,
        y - 362,
        282 * M,
        282 * M,
        255,
        0.37 * Qn(R),
        0.32 * S,
        S * (h + o * 0.47)
      );
    }
    for (const O of [-1, 1]) {
      const Y = O === S, D = x + O * P * (Y ? 1.19 : 0.78), k = y + (Y ? -558 : 239), F = b ? -t * 0.43 : i === Zr ? O * 0.37 * Qn(R) : 0.1 * O;
      if (!E && (Y || i === dr || i === Zr)) {
        for (let z = -2; z <= 2; z++) {
          const W = M * (189 - 35 * Math.abs(z)) * (1 + 0.055 * c);
          d(
            z === -2 ? B : Y ? a[(h + 3) % 5] : _,
            D + z * 146 * M,
            A + N - 32 * Math.abs(z),
            k + 27 * z,
            W * 1.21,
            W,
            W
          );
        }
        g(L, D, A - 321, k - 69, 155 * M, 338, 155 * M, 0.02, 0, F);
      } else {
        const z = R * 1.68 + (O < 0 ? en : 0), W = E ? x + P * Qn(z) : D, ot = E ? y + 0.85 * P * He(z) : k;
        g(L, W, A, ot, 105 * M, 241, 105 * M, 0.08, 0, E ? -0.56 * t * He(z) : F), d(_, W, A + 264, ot, 81 * M);
      }
      p(B, x + O * P * 1.5, A, y - 1165, 391 * M, 655, 397 * M, 0, 0, F * 0.73);
    }
    for (let O = -2; O <= 2; O++)
      p(
        O === 0 ? _ : L,
        x + O * 158 * M,
        A + 65 * Math.abs(O),
        y - 985,
        39 * M,
        109 * M,
        42 * M,
        0,
        0,
        O === 0 ? 0 : Math.sign(O) * 0.89
      );
  }
  if (i === dr) {
    const { x: h, y: v, z: x } = m(0.36);
    u(_, h, v - 264, x - 105, 794 * M, 563 * M, 550, 1.22, 0, o * 0.24), l(a[2], h, v - 282, x, 959 * M, 709 * M, 700, 1.28);
  }
  for (let h = 0; h < 96; h++) {
    const v = h * 0.618034 % 1, { x, y: A, z: y } = m(v), S = h % 2 ? 1 : -1, R = h * 2.39996, P = h % 3 === 1, B = (P ? 0.19 : 0.37) + 0.17 * (1 + Qn(R)), L = x + S * s * B, N = y + (P ? 630 : -66) + 238 * He(R), O = 2.3 + 3.8 * (1 + Qn(h * 1.39));
    f(
      h % 4 ? _ : a[h % 5],
      L,
      A,
      N,
      O,
      68 + 114 * (1 + Qn(h * 1.77)),
      O,
      0,
      0,
      b ? -t * 0.18 : 0
    ), h % 2 === 0 && d(a[h % 5], x + 0.68 * (L - x), A, N - 197, 16 + 13 * (1 + He(R)));
  }
}
const { sin: sr, cos: al, PI: jn } = Math, bn = 16, Fn = 17, Mn = 18, ii = 19, _n = 20, dn = 21, Bs = 22, Io = (i) => i >= bn && i <= dn;
function hg(i, t) {
  return -[5350, 5040, 6100, 4830, -4900, 5840][i - bn] * (0.41 + 0.59 * mt((t - 880) / 1270));
}
function Uo(i, t, e) {
  const n = sr(jn * e);
  switch (i) {
    case Fn:
      return { x: t * 495 * n * sr(jn * 2 * e), y: 415 * n * al(jn * 2 * e) };
    case Mn:
      return { x: t * 324 * n, y: -1480 * mt(e) + 347 * sr(jn * 2 * e) * n };
    case ii:
      return { x: t * 268 * n, y: 190 * n };
    case _n:
      return { x: t * 244 * n, y: 465 * n };
    case dn:
      return { x: t * 824 * sr(2 * jn * e) * n, y: 296 * n * al(jn * 2 * e) };
    default:
      return { x: 0, y: 0 };
  }
}
function Jl(i) {
  const t = Ot((i - 0.055) / 0.9);
  return t * t * (3 - 2 * t);
}
function fg(i, t, e, n) {
  const r = Jl(e), s = sr(jn * r), a = sr(2 * jn * r), { x: o, y: c } = Uo(i, t, r), l = Uo(i, t, Ot(r + 0.105)), u = Ot(s * 2) * Math.min(12e-4, 5.4 / Math.abs(n)), d = (o - l.x) * u, p = (c - l.y) * u, f = i === Fn ? 0.95 * s : i === Mn ? 0.29 * a : i === ii ? -0.66 * s : i === _n ? 0.27 * s : i === dn ? -0.53 * a : 0;
  return {
    x: o,
    y: c,
    u: r,
    bank: f,
    swivel: d,
    tilt: p,
    free: 1 - mt(Math.min(1 - e, e) * 4.9),
    pull: (i === _n ? 144 : -132) * s,
    wide: s * (i === bn ? 33 : i === Mn ? 38 : i === ii ? 26 : 29)
  };
}
const { sin: Ce, PI: Ge } = Math, Mr = 1, pr = 2, Qo = 3, Ql = 4, as = 5, Di = 6, mr = 7, Jr = 8, os = 9, Ii = 10, gr = 11, _r = 12, yr = 13, ui = 14, pn = 15, Qr = 23, ta = 24, ea = 25, na = 26;
function jl(i) {
  let t = 101;
  for (const e of i) t = Math.imul(31, t) + e.charCodeAt(0) | 0;
  return t >>> 0;
}
function ri(i, t, e, n) {
  const r = [], s = [];
  return (a) => {
    if (!r.length) for (let u = 1; u <= i; u++) r.push(u);
    let o = 0, c = -1 / 0;
    for (const [u, d] of r.entries()) {
      t = Math.imul(t, 1664525) + 1013904223 >>> 0;
      const p = t / 4294967296 + (a?.(d) ?? 0) - (s.includes(d) ? 10 : 0) - (s.length && e(s[0]) === e(d) ? 3 : 0) + (!s.length && e(d) === n ? 2 : 0);
      p > c && (c = p, o = u);
    }
    const l = r.splice(o, 1)[0];
    return s.unshift(l), s.length = Math.min(s.length, Math.max(1, Math.floor(i / 3))), l;
  };
}
const dg = (i) => i === Mr || i === Bs || Io(i);
function Gr(i, t) {
  const e = [...new Set(i)], n = ri(e.length, t, (r) => r);
  return () => e.length === 0 ? 0 : e.length === 1 ? e[0] : e[n() - 1];
}
const pg = [0, 1, 2, 3, 4, 5, 1, 4, 3, 2, 4, 2, 5, 1, 4, 1];
function mg(i, t, e, n = 1, r = !0, s = [], a = !0, o = 1) {
  let c = 0, l = 0, u = 0, d = 0;
  const p = (x) => {
    const A = r ? x : x + 1;
    return A <= pn ? A : A + Bs - pn;
  }, f = (s.length ? s : [e]).filter(
    (x) => x > 0 && (r || !dg(x)) && (a || !(sl(x) || x === ir))
  ), g = Gr(
    f.flatMap(
      (x) => x === Bs ? Array.from({ length: dn - bn + 1 }, (A, y) => bn + y) : x === Ur ? Array.from({ length: Ur - Bn }, (A, y) => Bn + y) : x === ir ? Array.from({ length: ir - ni }, (A, y) => ni + y) : [x]
    ),
    t ^ 22715
  ), M = f.length === 1 ? f[0] : 0, _ = ri(pn + (r ? 4 : 3), t, (x) => pg[p(x)] ?? [1, 3, 5, 4][p(x) - Qr]), m = ri(dn - bn + 1, t ^ 4435921, (x) => x, 1), T = ri(Ur - Bn, t ^ 746697, (x) => x), E = ri(ir - ni, t ^ 499254, (x) => x, 1);
  let b = -5, h = -4, v = -3;
  return Array.from({ length: i.length + 1 }, (x, A) => {
    const y = (i[A + 1]?.timeMs ?? 1 / 0) - (i[A]?.timeMs ?? 0), S = r && A - b >= 2 && (A - h >= 4 || A - h >= 3 && y > 1750), R = f.length > 1 ? g() : M, P = R === ir || !R && a && !S && A - h >= 2 && A - b >= 7 && y >= 1580, B = R === Ur || !R && !S && A - v >= 5 && (y >= 1520 || A - v >= 7), L = P ? ni - 1 + E() : B ? Bn - 1 + T() : R === Bs || !R && S ? bn - 1 + m() : R || p(
      _(
        (Y) => y < 1450 ? [Ql, Ii, Di, pn, pr].includes(p(Y)) ? 0.55 : -0.27 : p(Y) > pn ? 0.54 : 0
      )
    );
    Io(L) && (h = A);
    const N = jl(t + "|" + A) % 7 < 3 ? 1 : -1, O = { x: c, y: l, z: u, roll: d, route: L, dir: N, deep: Io(L), float: Bo(L), drop: sl(L) };
    if (O.drop) {
      b = A;
      const [Y, D, k] = cg(L, y);
      return c += N * Y, l += D * o, u += k, d = 0, O;
    }
    if (O.float) {
      v = A;
      const [Y, D, k] = Su(L);
      return c += N * Y, l += D, u += k, d = 0.112 * Ce(A * 1.4 + 0.69), O;
    }
    if (O.deep)
      return u += hg(L, y) * n, L === Mn && (l -= 1480), O;
    switch (L) {
      case Qr:
        u -= 463;
        break;
      case ta:
        c += N * 0.49, l += 491, u -= 176;
        break;
      case ea:
        c += N * 0.61, u -= 308;
        break;
      case na:
        c += N * 0.88, l -= 316, u -= 198;
        break;
      case Mr:
        u -= 1060;
        break;
      case pr:
        l -= 874, u -= 74;
        break;
      case Qo:
        c += N * 0.68, u -= 150;
        break;
      case as:
        c += N * 0.52, l += 838, u += 296;
        break;
      case Di:
        u += 723;
        break;
      case mr:
        c += N * 0.49, l -= 114, u -= 295;
        break;
      case Jr:
        l += 756, u -= 112;
        break;
      case os:
        c += N * 0.68, l -= 435, u -= 483;
        break;
      case Ii:
        c += N * 0.88;
        break;
      case gr:
        l -= 975, u -= 380;
        break;
      case _r:
        c += N * 0.37, l += 550, u -= 128;
        break;
      case yr:
        u -= 695;
        break;
      case ui:
        c += N * 0.72, l += 236, u += 76;
        break;
      case pn:
        u -= 95;
        break;
      default:
        c += N * 0.93, l += 244 * Ce(A * 1.26), u += 115;
    }
    return jo(L) || (d = 0.164 * Ce(A * 1.67 + 0.5)), O;
  });
}
const jo = (i) => [Mr, Di, yr, pn, Qr].includes(i);
function jr(i, t, e, n, r) {
  const s = i[t];
  return { ...s, x: s.x * e * n, y: s.y * n, z: s.z * n, roll: s.roll * r };
}
function tu(i, t, e, n) {
  const r = Ce(Ge * e), s = Ce(2 * Ge * e);
  if (Bo(i)) return Eu(i, t, e, n);
  switch (i) {
    case ta:
      return { x: t * 0.104 * n * r, y: -255 * r, z: 163 * r };
    case ea:
      return { x: -t * 0.156 * n * s, y: 243 * Ce(4 * Ge * e) * r, z: -152 * r };
    case na:
      return { x: -t * n * 0.174 * s, y: 118 * s, z: 133 * s };
    case as:
      return { x: t * r * n * 0.135, y: 0, z: -230 * r };
    case pr: {
      const a = Ot((e - 0.28) / 0.72);
      return { x: 0, y: Ce(a * Ge) ** 2 * Ce(Ge * a * 2.6) * 94, z: 0 };
    }
    case Ql:
      return { x: 0, y: r * t * 134, z: 0 };
    case mr:
      return { x: t * n * 0.084 * s, y: 192 * r, z: 256 * r };
    case os:
      return { x: 0, y: -270 * r, z: -121 * r };
    case Ii:
      return { x: 0, y: -382 * r, z: 150 * r };
    case gr:
      return { x: t * n * 0.176 * s, y: 0, z: -102 * r };
    case _r:
      return { x: t * n * 0.19 * r, y: -163 * r, z: 0 };
    case ui:
      return { x: 0, y: 230 * r, z: 128 * r };
    default:
      return { x: 0, y: 0, z: 0 };
  }
}
function eu(i, t, e, n, r) {
  const s = Math.floor(t), a = t - s, o = jr(i, s, e, n, r), c = jr(i, s + 1, e, n, r), { route: l, dir: u } = o;
  if (o.drop) {
    const x = lg(l, u, a, e);
    return {
      x: un(o.x, c.x, x.u) + x.x,
      y: un(o.y, c.y, x.u) + x.y,
      z: un(o.z, c.z, x.u) + x.z,
      roll: un(o.roll, c.roll, x.u) + r * x.bank,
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
    const x = fg(l, u, a, c.z - o.z);
    return {
      x: o.x + x.x,
      y: o.y + x.y * n,
      z: un(o.z, c.z, x.u),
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
  const d = [mr, gr, ui, _r, Ii, Jr].includes(l), p = o.float ? a * a * (3 - 2 * a) + 0.063 * Ce(2 * Ge * a) * Ce(Ge * a) : d ? a * a * (3 - 2 * a) + 0.105 * Ce(2 * Ge * a) * Ce(Ge * a) : a * a * (3 - 2 * a), f = Ce(Ge * p), g = Ce(2 * Ge * p), M = tu(l, u, p, e);
  let _ = 0, m = 0, T = 0, E = 180 * f, b = 1, h = 0, v = 0;
  switch (o.float && ({ swivel: _, tilt: m, twist: T, pull: E, wide: v } = bu(l, u, f, g), b = 1 - 0.74 * f), l) {
    case Qr:
      E = 674 * f, v = -15 * f, b = 1 - f, T = 0.136 * g;
      break;
    case ta:
      m = 0.26 * f, T = 0.62 * f, _ = -u * 0.3 * f, E = 316 * f;
      break;
    case ea:
      _ = u * 0.41 * g, m = 0.21 * Ce(4 * Ge * p) * f, T = -0.39 * g, E = 327 * f;
      break;
    case na:
      _ = u * 0.33 * f, T = 0.27 * g, E = 226 * g;
      break;
    case Mr:
      b = 1 - mt(Math.min(a, 1 - a) * 3.7), E = 0;
      break;
    case pr:
      m = -0.245 * f, T = 0.048 * f, E = 104 * f;
      break;
    case Qo:
      _ = u * 0.33 * f, T = 0.145 * f, E = 316 * f;
      break;
    case as:
      m = 0.14 * f, T = 0.69 * f;
      break;
    case Di:
      E = 374 * f, b = 1 - f;
      break;
    case mr:
      _ = u * 0.89 * f, m = 0.27 * g, T = -0.16 * f, E = 314 * f;
      break;
    case Jr:
      m = 0.45 * f, E = 282 * f, T = 0.06 * g;
      break;
    case os:
      m = -0.74 * f, _ = -0.27 * u * f, E = -118 * f, T = -0.21 * f;
      break;
    case Ii:
      T = 0.52 * g, m = -0.22 * f, E = 262 * f;
      break;
    case gr:
      T = -0.35 * g, _ = 0.33 * u * g, E = 146 * f;
      break;
    case _r:
      T = 1.18 * f, E = 292 * f;
      break;
    case yr:
      _ = u * 0.14 * g, E = -166 * f, b = 1 - f;
      break;
    case ui:
      m = 0.97 * f, _ = u * 0.28 * g, E = 756 * f, T = 0.19 * f;
      break;
    case pn:
      h = f, b = 1 - f, E = -425 * f, T = -0.12 * g;
      break;
  }
  return {
    x: un(o.x, c.x, p) + M.x,
    y: un(o.y, c.y, p) + M.y,
    z: un(o.z, c.z, p) + M.z,
    roll: un(o.roll, c.roll, p) + r * u * T,
    swivel: _,
    tilt: m,
    free: b,
    pull: E,
    focus: h,
    wide: v,
    u: p
  };
}
function gg(i, t, e, n, r, s, a) {
  if (e === 0 || !a) return;
  const o = jr(t, e, n, r, s), c = eu(t, e - 0.17, n, r, s), l = (u, d, p = 0.33) => a * d * Math.tanh(p * u / d);
  i.x += l(o.x - c.x, n * 0.034), i.y += l(o.y - c.y, t[e - 1].drop ? 83 : 35), i.roll += l(o.roll - c.roll, 0.029, 0.27), i.swivel += l(-c.swivel, 0.035, 0.31), i.tilt += l(-c.tilt, 0.031, 0.31), i.pull += l(o.z - c.z - c.pull, 58, 0.36), i.wide += l(-c.wide, 1.05, 0.19);
}
function _g(i, t, e, n) {
  const r = e >= 0, s = i[r ? t : t - 1] ?? i[t], { route: a, dir: o } = s, c = r ? 1 : -1, l = Ot(Math.abs(e)), u = mt((l - 0.05) / 0.81), d = mt((l - 0.4) / 0.51);
  let p = 0, f = 0, g = 0, M = 0, _ = 0, m = 0, T = 1, E = 1 - (r ? d : mt((l - 0.28) / 0.62));
  if (s.drop) {
    const b = Kl(a, r ? l : 1 - l), h = mt(r ? b / 0.24 : (1 - b) / 0.32);
    E = 1 - mt(((r ? b : 1 - b) - 0.12) / 0.26), M = c * 0.56 * h, m = c * o * 0.18 * h * n, g = -119 * h, T = 1 - 0.13 * h;
  }
  if (s.deep && (a === _n ? (E = r ? 1 - mt((l - 0.43) / 0.31) : 1 - mt((l - 0.16) / 0.195), r && (m = -o * 0.31 * u * n)) : E = r ? 1 - mt((l - 0.18) / 0.215) : 1 - mt((l - 0.52) / 0.39)), s.float) {
    const b = a === Fo ? -1 : 1;
    M = -c * b * 0.22 * u, _ = c * o * 0.34 * u, m = -o * c * (a === Oo ? 0.52 : 0.15) * u * n, f = c * b * 69 * u, g = -109 * u, E = 1 - mt((l - 0.32) / 0.53), a === yu && r && (E = 1 - mt((l - 0.21) / 0.32), p = -o * 370 * u);
  }
  return a === Mr && r && (E = 1 - mt((l - 0.29) / 0.3)), a === Qo && (_ = c * o * u * 1.63, g = -160 * u), a === pr && !r && (M = l * 0.54, f = -118 * Ce(l * Ge * 2.8) * Math.min(1, l * 3.6)), a === as && r && (M = -0.61 * l), a === Di && (r ? (T = 1 - 0.61 * u, m = -o * u * 0.37 * n, E = 1 - mt((l - 0.29) / 0.39)) : (E = 1 - mt((l - 0.2) / 0.49), g = -176 * u)), a === mr && (_ = -c * o * 0.77 * u, g = -158 * u), a === Jr && (M = -c * 1.75 * u, f = c * 126 * Ce(u * Ge), g = -248 * u), a === os && (M = c * 0.56 * u, m = o * 0.21 * u * n), a === Ii && (m = -c * o * 0.69 * u * n), a === gr && (_ = c * o * 0.54 * u), a === _r && (m = -c * o * 0.87 * u * n, M = -c * 0.44 * u), a === yr && r && (E = 1 - mt((l - 0.36) / 0.36)), a === ui && (M = -0.48 * u, m = o * c * 0.26 * u * n), a === Qr && (g = -148 * u, T = 1 - 0.4 * u, _ = c * o * 0.34 * u, E = 1 - mt((l - 0.28) / 0.44)), a === ta && (M = c * 0.67 * u, _ = -c * o * u, m = c * o * 1.08 * u * n, g = -194 * u), a === ea && (_ = -c * o * 0.65 * u, M = 0.47 * u), a === na && (m = c * o * 0.42 * u * n, _ = 0.51 * o * u), a === pn && (E = 1 - mt((l - 0.3) / 0.41), g = -103 * u), { x: p, y: f, z: g, rx: M, ry: _, rz: m, scale: T, opacity: E };
}
const vg = [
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
  ...Xs,
  "新系列轮播",
  ...Va,
  "失重组轮播"
], ol = vg.length - 1;
function xg(i, t, e, n = [], r = []) {
  if (r.length > 1) {
    const o = Gr(
      r.flatMap(
        (c) => c === Mi ? Xs.map((l, u) => ei + u) : c === ol ? Va.map((l, u) => Ei + u) : [c > Mi ? Ei + c - Mi - 1 : c - 1]
      ),
      t ^ 29662
    );
    return i.map(() => o());
  }
  if (e === ol) {
    const o = ri(Va.length, t ^ 1517786, (c) => c);
    return i.map(() => Ei + o() - 1);
  }
  if (e > Mi) return i.map(() => Ei + e - Mi - 1);
  if (e !== 0 && e !== Mi) return i.map(() => e - 1);
  const s = ri(Xs.length, t ^ 11807347, (o) => o % 4), a = ri(ei, t ^ 7972442, (o) => +(o > 12), 1);
  return i.map((o, c) => {
    if (!e && n[c]?.float) return Ei + n[c].route - Bn;
    const l = o.text.trim().length;
    return e === Mi || c % 5 === 0 || c % 5 === 2 ? ei - 1 + s((u) => ag(u + ei - 1, o.text)) : a(
      (u) => [15, 18, 20, 22].includes(u) ? l >= 6 ? 0.26 : -0.45 : [13, 16, 17, 24].includes(u) && l < 8 ? 0.25 : 0
    ) - 1;
  });
}
function Mg(i, t, e) {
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
function yg(i, t, e, n, r, s) {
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
const Ys = "zilux2.lyricFont", $s = "zilux2.lyricFonts", tc = [
  { id: "zh", label: "中文" },
  { id: "ja", label: "日文" },
  { id: "ko", label: "韩文" },
  { id: "en", label: "英文" }
], Sg = /* @__PURE__ */ new Set(), Eg = /[\u3040-\u30ff\u31f0-\u31ff]/, bg = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/, Tg = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/, Ag = /[A-Za-z\u00c0-\u024f]/;
function ts(i) {
  return (i ?? "").trim();
}
function nu() {
  try {
    return ts(window.localStorage.getItem(Ys));
  } catch {
    return "";
  }
}
function iu() {
  try {
    const i = window.localStorage.getItem($s);
    if (!i) return {};
    const t = JSON.parse(i), e = {};
    for (const { id: n } of tc) {
      const r = ts(typeof t[n] == "string" ? t[n] : "");
      r && (e[n] = r);
    }
    return e;
  } catch {
    return {};
  }
}
let si = nu(), fn = iu();
const ru = (i) => `"${i.replace(/["\\]/g, "\\$&")}"`;
function cl(i) {
  const t = { zh: 0, en: 0, ja: 0, ko: 0 };
  for (const r of Array.from(i))
    Eg.test(r) ? t.ja += 1 : bg.test(r) ? t.ko += 1 : Tg.test(r) ? t.zh += 1 : Ag.test(r) && (t.en += 1);
  let e = "", n = 0;
  for (const r of ["zh", "ja", "ko", "en"])
    t[r] > n && (n = t[r], e = r);
  return e;
}
function wg(i) {
  return i && fn[i] || si;
}
function ll(i, t) {
  return i ? `${ru(i)}, ${t}` : t;
}
const Rg = "zilux2.lyricFont.mode.";
function Cg(i) {
  try {
    const t = window.localStorage.getItem(Rg + i);
    if (!t) return { main: "", overrides: {} };
    const e = JSON.parse(t), n = {};
    for (const { id: r } of tc) {
      const s = ts(typeof e[r] == "string" ? e[r] : "");
      s && (n[r] = s);
    }
    return { main: ts(typeof e.main == "string" ? e.main : ""), overrides: n };
  } catch {
    return { main: "", overrides: {} };
  }
}
function ia(i, t, e) {
  if (e) {
    const r = Cg(e), s = t ? cl(t) : "", a = s && r.overrides[s] || r.main;
    if (a) return ll(a, i);
  }
  const n = t ? cl(t) : "";
  return ll(wg(n), i);
}
const Pg = "Zilux2 Sans SC, Segoe UI, Microsoft YaHei UI, system-ui, sans-serif";
function ec() {
  const i = document.documentElement;
  si ? i.style.setProperty("--lyric-font", ia(Pg)) : i.style.removeProperty("--lyric-font");
  for (const { id: t } of tc) {
    const e = fn[t];
    e ? i.style.setProperty(`--lyric-font-${t}`, ru(e)) : i.style.removeProperty(`--lyric-font-${t}`);
  }
}
function su() {
  for (const i of Sg)
    try {
      i(si, { ...fn });
    } catch (t) {
      console.warn("[lyrics] lyric font listener failed", t);
    }
}
function Lg(i, t = "") {
  const e = ts(i);
  if (t) {
    if ((fn[t] ?? "") === e) return;
    if (e) fn = { ...fn, [t]: e };
    else {
      const n = { ...fn };
      delete n[t], fn = n;
    }
  } else {
    if (e === si) return;
    si = e;
  }
  try {
    si ? window.localStorage.setItem(Ys, si) : window.localStorage.removeItem(Ys), Object.keys(fn).length > 0 ? window.localStorage.setItem($s, JSON.stringify(fn)) : window.localStorage.removeItem($s);
  } catch {
  }
  ec(), su();
}
ec();
window.addEventListener("storage", (i) => {
  i.key !== Ys && i.key !== $s && i.key !== null || (si = nu(), fn = iu(), ec(), su());
});
function ul(i, t, e, n) {
  const s = (/^[\x00-\x7f]+$/.test(i) ? "900 " : "500 ") + 192 + "px " + t, a = Gn(1);
  a.font = s;
  const o = Math.max(42, a.measureText(i).width), c = Gn(Math.min(3072, o + 112), 324);
  c.scale(c.canvas.width / (o + 112), 1), c.translate((o + 112) / 2, 324 / 2 - 6), c.textAlign = "center", c.textBaseline = "alphabetic", c.font = s, c.lineJoin = "round";
  const l = c.measureText(i), u = /[a-zA-Z0-9]/.test(i) ? 192 * 0.34 : /[\p{P}]/u.test(i) ? 192 * 0.36 : (l.actualBoundingBoxAscent - l.actualBoundingBoxDescent) / 2, d = (y, S, R = 0, P = 0) => {
    c.lineWidth = S, c.strokeStyle = y, c.strokeText(i, P, u + R);
  }, [, p, f, g, , M, _, m, T] = e, E = (...y) => {
    const S = c.createLinearGradient(-28, -92.16, 16, 97.92);
    return y.forEach((R, P) => S.addColorStop(P / (y.length - 1), R)), S;
  }, b = n === 1 ? m : _;
  c.shadowBlur = 11, c.shadowColor = T + "70", c.shadowOffsetY = 9, d(T, 32, 20, 11), c.shadowColor = "transparent";
  const h = E(M, b, M, T);
  for (let y = 18; y > 0; y -= 3) d(h, 30, y, y * 0.56);
  d(n === 1 ? g : p, 29, 11, 6), d(b, 29, 7, 4), d(K, 29), d(E(M, T, M), 18, 1), d(b, 11, 2, 1);
  const v = n === 0, x = v ? E("#ffffff", "#ffffff", K, f) : E("#ffffff", n === 1 ? g : p, b, b);
  d(v ? "#ffffff" : K, 4, -1.5, -1), d(x, 2), c.fillStyle = x, c.fillText(i, 0, u), c.globalCompositeOperation = "source-atop";
  const A = c.createLinearGradient(0, -92, 0, 58);
  return A.addColorStop(0, "#ffffff00"), A.addColorStop(0.26, "#ffffff68"), A.addColorStop(0.28, "#ffffff00"), c.fillStyle = A, c.fillRect(-o / 2 - 40, -98, o + 80, 150), { image: c.canvas, w: o / 192, h: c.canvas.height / 192, pad: 112 / 192 };
}
function Dg(i, t, e, n, r, s, a, o, c, l = 0) {
  const u = ia(
    '"Arial Black","华康方圆体W7","Microsoft YaHei","Yu Gothic","Zilux2 Sans SC",sans-serif',
    i.text,
    "candy"
  );
  let d = -1, p = -1 / 0;
  const f = ks(i), g = cu(f, s, a, o), M = f.map((L, N) => {
    L.onset !== p && (d++, p = L.onset);
    const O = g[N], Y = c && O.repeat ? [1, 0, 2][O.repeat.beat % 3] : c && O.key ? 2 : [2, 0, 1, 0, 0, 2][(d + e) % 6], D = ul(L.text, u, n, Y), k = r >= 12 ? 1 : N === 0 ? 1.16 : 1 + 0.085 * Math.cos(N * 2.2 + e);
    return { ...L, ...D, flavor: Y, mark: O, word: d, scale: k, space: L.gap ? 0.35 : 0.125, span: D.w * k };
  }), _ = r >= 12;
  if (_)
    for (const L of M)
      L.scale = Mg(r, L.word, d), L.span = L.w * L.scale, [13, 19, 21].includes(r) && L.time === L.onset && (L.space += 0.18);
  if (c)
    for (const L of M) {
      if (L.mark.repeat) {
        const N = L.mark.repeat;
        L.scale *= 0.89 + 0.22 * N.beat / Math.max(1, N.count - 1);
      } else L.mark.key && (L.scale = Math.min(1.38, L.scale * 1.16));
      (L.mark.key || L.mark.repeat || L.mark.held) && (L.space += L.mark.key ? 0.16 : 0.1), L.span = L.w * L.scale;
    }
  const m = M.slice();
  function T(L) {
    const N = m.map((D) => l === 1 ? [D.text] : zs(D.text)), O = [];
    for (let D = 0; D < m.length; ) {
      const k = m[D];
      let F = D, z = 0, W = !1;
      for (; F < m.length && m[F].onset === k.onset; )
        z += N[F].length, W || (W = N[F].length > 1 && /[\p{Script=Latin}\p{N}]/u.test(m[F].text)), F++;
      const ot = (e + k.word * 2) % 3, Et = z > 1 && (l === 2 || l === 0 && (W ? ot !== 1 : ot === 2)), At = Math.min(o, m[F]?.onset ?? 1 / 0, k.mark.end), J = Et ? Math.min(84, Math.max(0, At - k.onset) * 0.61 / (z - 1), 540 / (z - 1)) : 0;
      let nt = 0;
      for (let ft = D; ft < F; ft++)
        O.push({ step: J, time: k.onset + nt * J }), nt += N[ft].length;
      D = F;
    }
    const Y = L.glyphs.flatMap((D, k) => {
      const F = m[k], z = N[k], { step: W, time: ot } = O[k];
      if (!W) return [{ ...D, letter: !1 }];
      if (z.length === 1) return [{ ...D, time: ot, letter: !0 }];
      const Et = z.map((ft) => ul(ft, u, n, F.flavor)), At = 0.062, J = D.advance / (Et.reduce((ft, Ft) => ft + Ft.w, 0) + At * (Et.length - 1));
      let nt = -0.5 * D.advance;
      return Et.map((ft, Ft) => {
        const tt = ft.w * J, j = nt + tt * 0.5;
        return nt += tt + At * J, {
          ...D,
          letter: !0,
          time: ot + W * Ft,
          text: z[Ft],
          image: ft.image,
          advance: tt,
          w: (ft.w + ft.pad) * J,
          x: D.x + j * Math.cos(D.rot),
          y: D.y + j * Math.sin(D.rot)
        };
      });
    });
    return { ...L, glyphs: Y };
  }
  if (r >= ei && M.length) return T(og(M, r, t, !!i.translation));
  const E = [];
  let b = M.reduce((L, N) => L + N.span + N.space, 0);
  const h = t > 1300 ? [7.4, 8.7, 6.5, 5.4, 7.2, 9][e % 6] : t > 800 ? 5.9 : 4.5, v = [14, 17, 18, 19, 21].includes(r) && d > 0 && b >= 4.6, x = [12, 16, 22, 23].includes(r), A = Math.min(
    // 上限放到 4（原来是宽屏 3、窄屏 4）：快歌两句被合并成一行时（32 字很常见），
    // 3 行会把每行顶到 10 字以上、超出 max 行宽，字号被挤到看不清、最右侧的字贴出画面。
    // 给到 4 行后由 em 的高度项接管，字明显变大，也不会溢出；再往上加行会让
    // 单句字号反而不如整句成段的观感统一，所以封在 4。
    4,
    Math.max(v ? 2 : 1, Math.ceil(b / (x && t > 1300 ? 9.7 : h)))
  );
  for (let L = 0; L < A && M.length; L++) {
    const N = b / (A - L);
    let O = 0;
    const Y = [];
    for (; M.length; ) {
      const D = M[0], k = D.space + D.span, z = Y.at(-1)?.onset !== D.onset;
      let W = k;
      if (z)
        for (let ot = 1; ot < M.length && M[ot].onset === D.onset; ot++)
          W += M[ot].space + M[ot].span;
      if (L < A - 1 && Y.length && (z ? O + W * 0.5 > N : O > N * 1.25) && !/^[。，！？」、!?.,]/.test(D.text))
        break;
      Y.push(M.shift()), O += k;
    }
    b -= O, E.push(Y);
  }
  const y = E.map((L) => L.reduce((N, O) => N + O.space + O.span, 0) - L[0].space), S = c && E.some((L) => L.some((N) => N.mark.repeat || N.mark.key)) ? 1.63 : _ ? [13, 15, 17, 18, 19].includes(r) ? 1.64 : 1.4 : 1.26, R = Math.min(
    E.length === 1 ? 346 : 259,
    (i.translation ? 510 : 570) / (E.length * S),
    t * (t < 900 ? 0.8 : 0.724) / (Math.max(...y) + 0.52)
  ), P = E.flatMap((L, N) => {
    const O = [0.116, 0.12, -0.053, 0.15, -0.123, 0.075, -0.08, 0, 0.038, 0.12, -0.152, 0.064][e % 12], Y = (_ ? [13, 17, 19, 21].includes(r) ? 1.12 : 0.14 : 1) * ((E.length === 1 ? 0.16 : N % 2 === 0 ? -1 : 1) * (r === 17 ? 1 : r === 13 || e % 3 === 1 ? -1 : 1) * Math.min(t * 0.125, (t * 0.784 - y[N] * R) / 2));
    let D = -y[N] / 2;
    return L.map((k, F) => {
      F && (D += k.space);
      const z = (D + k.span / 2) * R + Y;
      D += k.span;
      const W = e % 4 === 1 && E.length === 1 ? 0.25 * Math.cos(z * 6 / t) : e % 3 === 2 ? 0.085 - 0.42 * Math.pow(2 * z / t, 2) : 0, ot = yg(r, N, E.length, (z - Y) * 2 / (y[N] * R), k.word, y[N]), Et = _ ? (i.translation ? 46 : 0) + (S * ((E.length - 1) / 2 - N) + ot.y) * R : (i.translation ? 46 : 0) + (S * ((E.length - 1) / 2 - N) + W + 0.048 * Math.sin(F * 4 + N) + 0.085 * Math.sin(k.word * 2.7 + e)) * R + O * z;
      return {
        row: N,
        text: k.text,
        mark: k.mark,
        advance: k.span * R,
        word: k.word,
        depth: (_ ? ot.depth : 0) + (_ ? 49 : 88) * Math.sin(k.word * 2.31 + e * 1.21 + 0.5) + 52 * ((E.length - 1) / 2 - N),
        image: k.image,
        time: k.time,
        onset: k.onset,
        end: k.end,
        x: z,
        y: Et + (c && k.mark.repeat ? (k.mark.repeat.beat % 2 ? 1 : -1) * R * (E.length > 1 ? 0.065 : 0.145) : 0),
        rot: _ ? ot.angle : O + Math.sin(F * 2 + N + e) * 0.033,
        w: (k.w + k.pad) * k.scale * R,
        h: k.h * k.scale * R
      };
    });
  }), B = Math.min(...P.map((L) => L.y - L.h * 0.332));
  return T({ glyphs: P, bottom: B, em: R });
}
function au(i) {
  const t = Array.from(i.trim()).slice(0, 26).join(""), e = Gn(1);
  e.font = "900 174px " + ia('"Arial Black","Microsoft YaHei",sans-serif', t, "candy");
  const n = e.measureText(t).width + 48, r = Gn(Math.min(3072, n), 264);
  return r.scale(r.canvas.width / n, 1), r.font = e.font, r.textBaseline = "middle", r.lineJoin = "round", r.strokeStyle = K, r.lineWidth = 3.1, r.strokeText(t, 24, 139), { image: r.canvas, ratio: n / 264 };
}
function Ig(i, t, e) {
  const n = Gn(1), r = "bold 62px " + ia('"Microsoft YaHei", sans-serif', i, "candy");
  n.font = r;
  const s = n.measureText(i).width + 136, a = Gn(Math.min(3072, s), 122);
  a.scale(a.canvas.width / s, 1), a.beginPath(), a.roundRect(6, 6, s - 12, 110, 55), a.fillStyle = e, a.fill(), a.lineWidth = 3, a.strokeStyle = K, a.stroke(), a.fillStyle = K, a.textAlign = "center", a.font = r, a.textBaseline = "middle", a.fillText(i, s / 2, 64);
  const o = Math.min(0.58, t * 0.78 / s);
  return { image: a.canvas, w: s * o, h: 122 * o };
}
const { sin: Re, cos: Ds, PI: In } = Math;
function Ug() {
  const i = new Ni(1, 1, 10, 12), t = i.getAttribute("position"), e = i.getAttribute("uv");
  t.setUsage(Nr);
  let n = !1;
  function r(s, a, o, c) {
    if (!o && !n) return;
    n = !!o;
    const l = s * 0.0116 + 0.19 * Re(s * 5e-3) - a * 1.52, u = o * Math.min(1.24, c), d = o * (0.087 * Re(l - 0.48) + 0.026 * Re(2 * l - 0.92));
    for (let p = 0; p <= 12; p++) {
      const f = 1 - p / 12, g = u * (9e-3 + f * f * 0.094) * Re(l - 1.18 * f), M = 1 + d * (0.52 + 2.8 * f * (1 - f)), _ = (f - 0.19) / (1 + d) - 0.31;
      for (let m = 0; m <= 10; m++) {
        const T = p * 11 + m, E = e.getX(T) - 0.5;
        t.setXY(T, E * M + g, _ + E * E * d * (0.6 - f));
      }
    }
    t.needsUpdate = !0;
  }
  return { geometry: i, wobble: r };
}
function Ng(i) {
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
function Fg(i, t, e, n, r, s, a) {
  const o = [], c = i.map((E, b) => {
    const { mark: h } = E;
    if (!h.key && !h.held && !h.repeat) return null;
    let x = o.at(-1);
    if (!x || x.row !== E.row || x.mark !== h)
      x = {
        text: E.text,
        lastGlyph: E.time,
        mark: h,
        row: E.row,
        start: h.start,
        end: h.end,
        x: E.x,
        y: E.y,
        span: E.advance,
        power: 0,
        progress: 0
      }, o.push(x);
    else {
      const S = x.x - x.span * 0.5, R = E.x + E.advance * 0.5;
      x.text += E.text, x.lastGlyph = Math.max(E.time, x.lastGlyph), x.x = (S + R) * 0.5, x.y = (x.y + E.y) * 0.5, x.span = R - S;
    }
    const A = Ng(E.mesh.material), y = h.repeat || h.key ? [0, 1].map((S) => {
      const R = new Me(
        E.mesh.geometry,
        new Li({
          map: E.mesh.material.map,
          transparent: !0,
          depthTest: !1,
          depthWrite: !1,
          color: r[S ? 7 : 6]
        })
      );
      return R.visible = !1, R.renderOrder = 158 + S + b * 1e-4, e.add(R), R;
    }) : [];
    return { act: x, shine: A, copies: y };
  }), l = o.filter((E) => E.mark.key).slice(0, 6).map((E) => {
    const b = au(E.text + "  " + E.text + "  " + E.text), h = new Bl(b.image);
    h.colorSpace = ke;
    const v = new Me(
      a,
      new Li({ map: h, transparent: !0, depthWrite: !1, depthTest: !1 })
    );
    return v.visible = !1, v.renderOrder = 84, e.add(v), { a: E, face: v, ratio: b.ratio };
  }), u = n.make, d = o.length ? Array.from(
    { length: 9 },
    (E, b) => u(e, b === 0 ? "star" : "pearl", b % 2 ? "#fff6dc" : r[7], 248 - b)
  ) : [], p = o.length ? Array.from(
    { length: 12 },
    (E, b) => u(e, b % 3 === 0 ? "star" : "strand", b % 3 === 1 ? "#fffef3" : r[[6, 7, 2][b % 3]], 118 + b)
  ) : [], f = o.some((E) => E.mark.held) ? [0, 1].map((E) => u(e, "hoop", E ? "#fffef4" : r[7], 133 + E)) : [], g = [...d, ...p, ...f];
  let M = 0;
  function _(E, b, h) {
    for (const D of g) D.visible = !1;
    let v, x = 0;
    for (const D of o) {
      const k = E - D.start, F = D.end - D.start, { held: z, repeat: W } = D.mark;
      D.progress = Ot(k / Math.max(120, F));
      const ot = z ? F : W ? Math.min(435, F) : Math.min(608, Math.max(245, F));
      D.power = b * mt(k / (z ? 320 : W ? 170 : 215)) * (1 - mt((k - ot + 48) / (z ? 282 : W ? 214 : 304))), D.power && ((!v || D.power > v.power) && (v = D), x += D.power);
    }
    for (const { a: D, face: k, ratio: F } of l) {
      const z = Ot((E - D.lastGlyph - 65) / 780), W = Math.min(359, t * 1.85), ot = s % 2 ? 1 : -1;
      k.visible = z > 0 && z < 1 && D.power > 1e-3, k.visible && (k.scale.set(W * F, W * (0.6 + 0.4 * mt(z * 3)), 1), k.position.set(D.x * 0.53 + ot * (0.5 - z) * W * 1.7, D.y > 0 ? -315 : 315, -196), k.rotation.z = ot * 0.156, k.material.opacity = 0.64 * h * Ot(D.power) * mt(z * 4) * (1 - mt((z - 0.51) / 0.49)));
    }
    if (M = Ot(x), !v || h <= 1e-3) return;
    const A = v, y = A.mark, S = E - A.start, R = A.progress, P = Ot(A.power), B = P * h, L = A.span * 0.55 + t * 0.21, N = t * 0.79, O = s % 2 ? 1 : -1;
    function Y(D, k, F, z, W, ot = 1) {
      D.visible = !0;
      const Et = 1 - z / 1292;
      D.position.set(k * Et, F * Et, z), D.scale.setScalar(W * Et), D.material.uniforms.alpha.value = B * ot;
    }
    if (y.key || y.repeat) {
      const D = 1 - (1 - Ot(S / 660)) ** 3;
      p.forEach((k, F) => {
        const z = F * In / 6 + 0.26 * D + s, W = 0.85 + 0.61 * D;
        Y(
          k,
          A.x + L * W * Ds(z),
          A.y + N * W * Re(z),
          -116 + 68 * Re(z),
          t * (0.109 + 0.071 * Re(D * In)) * P,
          1 - 0.41 * D
        ), k.rotation.set(0.5 * Ds(z), 0.3 * Re(z), z - In / 2), F % 3 && (k.scale.y *= 1.94);
      });
    }
    if (y.held) {
      const D = S * 37e-4 * O;
      f.forEach((k, F) => {
        Y(k, A.x, A.y, -92 - F * 28, 1, 0.82);
        const z = (0.69 + 0.31 * P) * (1 + F * 0.17);
        k.scale.set(1.45 * L * z, 1.56 * N * z, 0.41 * t), k.rotation.set(0.82 + 0.24 * Ds(D), 0.24 * Re(D), 0.24 * Re(D + F * 0.57));
      }), d.forEach((k, F) => {
        const z = D - F * 0.123 * O, W = 158 * Re(z);
        k.renderOrder = W > 0 ? 246 : 146, Y(
          k,
          A.x + L * 1.21 * Ds(z),
          A.y + N * 1.04 * Re(z),
          W,
          t * (F === 0 ? 0.188 : 0.076 * (1 - F / 11)),
          1 - F * 0.084
        ), k.rotation.set(0.46 * Re(z), z, z * 2);
      });
    } else if (y.repeat) {
      const D = y.repeat, k = o.find((z) => z.mark.repeat?.group === D.group && z.mark.repeat.beat === D.beat + 1), F = k ? Ot(S / Math.max(1, k.start - A.start)) : R;
      d.forEach((z, W) => {
        const ot = Ot(F - W * 0.042), Et = un(A.x, k?.x ?? A.x, mt(ot)), At = un(A.y, k?.y ?? A.y, mt(ot)) + t * (0.71 + 0.47 * Re(ot * In));
        Y(z, Et, At, 130 * Re(ot * In), t * (W === 0 ? 0.205 : 0.064 * (1 - W / 10)), 1 - W * 0.09), z.rotation.set(0.3, ot * In, ot * In * 1.4);
      });
    }
  }
  function m(E, b, h, v, x) {
    const A = c[E];
    if (!A) return;
    const { act: y, shine: S } = A, { held: R, key: P, repeat: B } = y.mark, L = y.power, N = y.progress, O = (b.x - y.x) / y.span;
    b.jelly?.wobble(v - y.start, O, x * Ot(L), h.h / Math.max(1, h.w));
    const Y = Re(In * (2 * N - O * 0.91)), D = R ? 0.095 * Y : B ? 0.175 * Re(In * N) : 0.067, k = L * (P ? 0.096 : R ? 0.064 : 0.074);
    h.x += (b.x - y.x) * k, h.y += t * L * D, h.z += L * (P ? 71 : R ? 44 : 58), h.rz += L * (R ? 0.054 * Y : B ? 0.084 * (B.beat % 2 ? -1 : 1) : 0.031), h.w *= 1 + k, h.h *= 1 + k + (R ? 0.073 * L * Y : 0);
    const F = R ? N * 1.43 - 0.21 : N * 1.44 - 0.22;
    S.set(0.5 + ((F - 0.5) * y.span - (b.x - y.x)) / Math.max(h.w, 1), 0.84 * Ot(L));
  }
  function T(E, b, h) {
    const v = c[E];
    if (!v) return;
    const x = b.mesh;
    v.copies.forEach((A, y) => {
      const S = Ot((h - 38 * y) / 536);
      if (A.visible = x.visible && S > 0 && S < 1 && v.act.power > 1e-3, !A.visible) return;
      const R = (v.act.mark.repeat?.beat ?? 0) % 2 ? -1 : 1;
      A.position.copy(x.position), A.position.x -= t * (y + 1) * 0.14 * S, A.position.y += R * t * (0.24 + y * 0.18) * S, A.position.z -= S * (126 + y * 98), A.rotation.copy(x.rotation), A.rotation.z += R * 0.126 * S, A.scale.copy(x.scale), A.material.opacity = x.material.opacity * Ot(v.act.power) * (1 - mt(S)) * 0.6;
    });
  }
  return {
    animate: _,
    get light() {
      return M;
    },
    focus(E) {
      return _u(o, E, s);
    },
    pose: m,
    echo: T,
    dispose() {
      for (const { face: E } of l)
        E.material.map?.dispose(), E.material.dispose();
      for (const E of g) E.material.dispose();
      for (const E of c) E?.copies.forEach((b) => b.material.dispose());
    }
  };
}
const { sin: we, cos: ze, PI: ou } = Math, Or = ou * 2;
function Og() {
  const i = Array.from({ length: 60 }, (t, e) => {
    const n = e * Or / 60, r = 1 + 0.175 * ze(n * 5);
    return new X(r * we(n), r * ze(n), 0.035 * we(n * 10));
  });
  return new Qs(new Ko(i, !0), 120, 0.054, 10, !0);
}
function Bg(i) {
  const t = new Ri();
  t.renderOrder = 1, t.visible = !1, i.add(t);
  const e = { alpha: { value: 0 }, mist: { value: new jt() }, reach: { value: 1 }, clock: { value: 0 } }, n = new rn({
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
  }), r = new We(), s = new jt(), a = [], o = n.clone();
  o.uniforms = e, o.defines = { RIBBON: 1 };
  function c(y, S, R = n) {
    const P = new Wh(y, R, S);
    return P.frustumCulled = !1, P.instanceMatrix.setUsage(Nr), P.setColorAt(0, s), P.instanceColor.setUsage(Nr), P.renderOrder = a.length, a.push(P), t.add(P), (B, L, N, O, Y, D = Y, k = Y, F = 0, z = 0, W = 0) => {
      r.position.set(L, N, O), r.scale.set(Y, D, k), r.rotation.set(F, z, W), r.updateMatrix(), P.setMatrixAt(P.count, r.matrix), P.setColorAt(P.count++, s.set(B));
    };
  }
  const l = c(new Js(1, 0.068, 12, 72), 28), u = c(Og(), 14), d = c(new li(1, 14, 10), 196), p = c(new $r(0.5, 1, 4, 10), 110), f = c(new $r(0.5, 1, 4, 10), 32, o), g = 14, M = 112, _ = Array.from({ length: 6 }, () => {
    const y = new Ni(1, 1, g, M), S = y.getAttribute("position"), R = y.getAttribute("normal");
    return S.setUsage(Nr), R.setUsage(Nr), { position: S, normal: R, draw: c(y, 1, o) };
  }), m = new X(), T = new X(), E = new X(), b = new X(0, 1, 0), h = Array.from({ length: g + 1 }, (y, S) => [ze(Or * S / g), we(Or * S / g)]), v = c(new li(1, 8, 6), 104);
  function x(y, S, R, P, B, L, N, O, Y) {
    if (t.visible = (y.deep || y.drop) && R > 0.055 && R < 0.97, !t.visible) return;
    const { route: D, dir: k } = y, F = (S.z - y.z) * P, z = mt((R - 0.055) / 0.233) * (1 - mt((R - 0.685) / 0.282)), W = Math.min(1.1, Math.max(0.58, Math.sqrt(Y / 1590)));
    t.position.set(y.x * Y * P, y.y * P, y.z * P), e.alpha.value = z, e.mist.value.set(L[0]), e.reach.value = Math.max(4150, Math.abs(F) * 0.91), e.clock.value = N;
    for (const tt of a) tt.count = 0;
    const ot = "#fffdf6", Et = [B[6], L[7], B[3], L[6], B[7], ot];
    if (y.drop) {
      e.alpha.value = mt((R - 0.105) / 0.205) * (1 - mt((R - 0.744) / 0.184)), ug(
        D,
        k,
        (S.x - y.x) * Y * P,
        (S.y - y.y) * P,
        F,
        Y,
        Et,
        N,
        O,
        l,
        u,
        d,
        p,
        v,
        f
      ), A();
      return;
    }
    const At = (D === dn ? 985 : D === Fn ? 811 : 743) * W;
    function J(tt) {
      const j = Uo(D, k, Ot(tt));
      return { x: j.x, y: j.y * P, z: F * tt };
    }
    const nt = D === ii ? 8 : D === _n ? 9 : D === bn ? 10 : 6;
    for (let tt = 0; tt < nt; tt++) {
      const j = (tt + 0.25) / nt, { x: bt, y: U, z: St } = J(j), it = k * (tt * 0.29 + N * 0.18), _t = At * (1 + 0.095 * ze(it * 4) + 0.045 * O), gt = Et[tt % 5];
      if (D === ii)
        u(gt, bt, U, St, _t, _t, _t, 0, 0, it), l(ot, bt, U, St - 46, _t * 1.254, _t * 1.254, _t * 0.55, 0, 0, it);
      else if (D === bn || D === _n) {
        const Vt = D === _n ? 0.23 * we(it * 2) : 0.08 * ze(it);
        l(gt, bt, U, St, _t * 1.12, _t, _t, Vt, 0.07 * we(it), it), l(ot, bt, U, St + 106, _t * 1.21, _t * 1.08, _t * 0.45, Vt, 0.07 * we(it), it);
      } else D === Mn ? l(gt, bt, U, St, _t * 1.37, _t * 1.05, _t, 0.23 * ze(it), 0, 0.1 * we(it)) : D === Fn && l(gt, bt, U, St, _t * 1.16, _t * 0.91, _t, 0.29 * we(it), 0.34 * ze(it), it * 2.65);
      if (D !== dn)
        for (let Vt = 0; Vt < 12; Vt++) {
          const Rt = it + Or * Vt / 12, Bt = _t * (D === ii ? 1.13 : 0.883);
          d(
            Vt % 3 ? ot : Et[(Vt + tt) % 5],
            bt + Bt * ze(Rt),
            U + Bt * we(Rt),
            St + 49 * ze(Rt * 3),
            W * (Vt % 3 ? 21 : 58)
          );
        }
    }
    const ft = D === Fn ? 6 : D === bn ? 5 : D === Mn || D === dn ? 4 : 3;
    function Ft(tt, j) {
      const bt = J(j), U = Or * tt / ft + k * (D === Fn ? j * 8.6 : D === ii ? j * 3.15 : D === _n ? -j * 4.4 : 0.38 * we(j * ou)) + 0.06 * N, St = At * (D === Fn ? 0.91 : 1.21);
      return D === dn || D === Mn ? (bt.x += (tt % 2 ? 1 : -1) * St * (tt < 2 ? 0.57 : 1.1), bt.y += St * (tt < 2 ? -0.58 : D === Mn ? -0.69 : 0.67)) : (bt.x += St * ze(U), bt.y += St * we(U)), bt;
    }
    for (let tt = 0; tt < ft; tt++) {
      const { position: j, normal: bt, draw: U } = _[tt], St = W * (D === Fn ? 45 : tt % 2 ? 14 : 25);
      let it = Ft(tt, 0), _t = it;
      for (let gt = 0; gt <= M; gt++) {
        const Vt = gt < M ? Ft(tt, (gt + 1) / M) : it;
        m.set(Vt.x - _t.x, Vt.y - _t.y, Vt.z - _t.z).normalize(), T.crossVectors(m, b).normalize(), E.crossVectors(T, m);
        for (let Rt = 0; Rt <= g; Rt++) {
          const [Bt, ne] = h[Rt], te = gt * (g + 1) + Rt, I = Bt * T.x + ne * E.x, w = Bt * T.y + ne * E.y, $ = Bt * T.z + ne * E.z;
          bt.setXYZ(te, I, w, $), j.setXYZ(te, it.x + St * I, it.y + St * w, it.z + St * $);
        }
        _t = it, it = Vt;
      }
      j.needsUpdate = !0, bt.needsUpdate = !0, U(Et[tt % 5], 0, 0, 0, 1);
    }
    for (let tt = 0; tt < 38; tt++) {
      const j = (tt + 0.5) / 38, { x: bt, y: U, z: St } = J(j), it = tt % 2 ? 1 : -1, _t = tt * 2.399 + k * N * 0.39;
      if (D === dn || D === Mn) {
        const gt = 416 + 315 * (1 + we(tt * 1.262)), Vt = W * (141 + 52 * ze(tt * 2.1)), Rt = bt + it * At * (0.89 + 0.24 * we(tt * 3.57)), Bt = U - 963 + gt * 0.47;
        p(Et[tt % 5], Rt, Bt, St, Vt, gt, Vt, 0.08, 0.06, -it * 0.19), d(tt % 2 ? ot : B[2], Rt + it * gt * 0.16, Bt + gt * 0.96, St, Vt * 0.41), D === dn && p(Et[(tt + 1) % 5], Rt, U + 1064, St, Vt, gt * 0.71, Vt, 0, 0, -it * 0.26);
      } else {
        const gt = At * (1.43 + 0.51 * we(tt * 2));
        p(Et[tt % 5], bt + ze(_t) * gt, U + we(_t) * gt, St, 109, 244, 105, _t, 0.23, _t);
      }
    }
    for (let tt = 0; tt < 92; tt++) {
      const j = tt * 0.61803399 % 1, { x: bt, y: U, z: St } = J(j), it = tt * 2.39, _t = At * (0.67 + 0.37 * (1 + we(tt * 4.3))), gt = 3.1 + 2.3 * (1 + we(tt * 9.7));
      v(
        tt % 4 ? ot : Et[tt % 5],
        bt + _t * ze(it),
        U + _t * we(it),
        St,
        gt,
        gt,
        88 + 137 * (1 + ze(tt * 4.5))
      );
    }
    A();
  }
  function A() {
    for (const y of a)
      y.visible = y.count > 0, y.instanceMatrix.needsUpdate = !0, y.instanceColor.needsUpdate = !0;
  }
  return {
    frame: x,
    hide() {
      t.visible = !1;
    },
    dispose() {
      i.remove(t);
      for (const y of a)
        y.geometry.dispose(), y.dispose();
      o.dispose(), n.dispose();
    }
  };
}
function zg(i, t, e) {
  const [, n, r, s, a, o] = e, c = [], l = t / 1600, u = Math.min(1, Math.sqrt(l)), d = (h, v, x, A, y, S, R, P, B, L = {}) => {
    c.push({ shape: h, color: v, x: x * l, y: A, z: y, w: S, h: R, angle: P, delay: B, ...L });
  }, p = (h, v, x, A, y, S, R = {}) => d("circle", h, v, x, A, y * 2 * u, y * 2 * u, 0, S, R), f = (h, v, x, A, y, S, R, P, B, L = 0) => d("arc", h, v, x, A, y * 2 * u, y * 2 * u, R, B, { radius: S * u, sweep: P, spin: L }), g = (h, v, x, A, y, S, R, P, B = {}) => d("bar", h, v, x, A, y, S, R, P, B), M = (h, v, x, A, y, S) => {
    A.forEach((R, P) => {
      const B = (P - (A.length - 1) / 2) * (S + 14);
      g(
        R,
        h - B * Math.sin(x),
        v + B * Math.cos(x),
        -108 + P,
        y - P * 53,
        S,
        x,
        P * 0.09 + 0.06,
        { radius: S / 2 }
      );
    });
  }, _ = [n, r, s, a, K], { sin: m, cos: T, PI: E } = Math, b = (h, v, x, A, y, S = "solid") => g(v, 0, x, -405 + h, 2450, A, y, -0.045 - h * 0.056, {
    radius: A / 2,
    print: S,
    pitch: 36,
    speed: 21
  });
  switch (i) {
    case 0:
      g(n, 0, -440, -495, 3200, 950, 0.24, -0.08), p(r, -622, 276, -375, 552, -0.17), p(K, -627, 265, -370, 480, 0.033, { print: "dots", pitch: 28, opacity: 0.85 }), g(s, 707, -403, -290, 1940, 520, 0.92, -0.48), g(K, 736, -372, -282, 1810, 155, 0.92, 0.215, { print: "stripes", pitch: 24, speed: 18 }), f(K, -480, 214, -244, 449, 10, 0.12, 0.88, 0.14, 0.13), f(a, 498, -230, -159, 388, 68, -1.36, 0.71, 0.02, -0.33), f(K, 498, -230, -146, 417, 8, -1.72, 0.61, 0.19, -0.33), M(648, 347, 0.19, [K, K, K], 552, 13);
      break;
    case 1:
      g(K, -190, -285, -498, 3050, 930, -0.32, -0.02, { print: "grid", pitch: 88, opacity: 0.52 });
      for (let h = 0; h < 4; h++) p(n, -930 + h * 615, -605 + h * 96, -440 + h, 453, -0.09 - h * 0.11);
      p(r, 639, 236, -386, 549, -0.2), f(s, 646, 260, -321, 445, 139, 1.5, 0.83, 0.061, 0.28), p(K, 734, 135, -231, 295, 0.26, { print: "check", pitch: 52, opacity: 0.54, speed: 27 }), g(a, -609, 290, -188, 1670, 137, 0.64, -0.36, { radius: 68 }), g(K, -652, 367, -185, 1610, 25, 0.64, -0.52, { radius: 12 }), g(K, -700, -349, -166, 794, 210, 0.14, 0.07, { print: "dots", pitch: 24 }), M(475, -328, 0.21, [K, s, K], 710, 28);
      break;
    case 2:
      p(n, -210, 45, -503, 912, -0.04), p(K, -206, 45, -460, 838, -0.22, { print: "dots", pitch: 32, opacity: 0.46 });
      for (let h = 0; h < 5; h++)
        f(
          [r, K, s, a, K][h],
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
      g(s, 664, -351, -241, 740, 834, -0.41, -0.44, { print: "stripes", pitch: 36, speed: 27 }), p(r, 744, -406, -175, 268, 0.04), M(-651, -331, -0.28, [a, K, a], 580, 20);
      break;
    case 3:
      g(n, 0, 0, -520, 3200, 1070, -0.49, -0.03, { print: "check", pitch: 98, opacity: 0.55, speed: 19 });
      for (let h = 0; h < 5; h++) {
        const v = 0.27 + (h % 2 ? Math.PI : 0);
        g(
          [a, r, K, r, a][h],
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
      p(s, -612, 312, -295, 300, -0.42), p(K, -626, 298, -287, 252, 0.245, { print: "stripes", pitch: 27, speed: 18 }), f(o, 700, -297, -213, 340, 25, 0, 0.68, 0.06, -0.46), M(522, 380, 0.27, [K, o], 800, 16);
      break;
    case 4:
      for (let h = 0; h < 7; h++) {
        const v = 1020 + 280 * Math.sin(h * 3.5);
        g(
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
      p(K, 427, 203, -311, 571, 0.31, { print: "dots", pitch: 29, opacity: 0.75 }), f(K, -612, -349, -228, 382, 80, 0.9, 0.64, 0.01, 0.28), g(a, 579, 48, -186, 1170, 142, 1.23, 0.04, { print: "stripes", pitch: 22, speed: -18 }), M(-577, 364, -0.09, [o, K], 634, 12);
      break;
    case 5:
      g(n, 493, 201, -528, 2750, 1100, 0.77, -0.04), g(K, -120, -183, -496, 2600, 1700, 0.77, -0.2, { print: "grid", pitch: 96, opacity: 0.56 }), p(r, -691, -372, -391, 620, -0.18), p(s, 692, 380, -362, 530, -0.25), f(K, -663, -373, -336, 488, 56, 1.27, 0.79, -0.38, -0.28), f(a, 644, 288, -315, 513, 107, -0.4, 0.77, -0.44, 0.42);
      for (let h = 0; h < 5; h++)
        d("wave", K, 6, h * 41 - 336, -199 + h, 2380, 119, 0.035, 0.032 + h * 0.071, {
          radius: 10,
          pitch: 553,
          speed: 15
        });
      M(-656, 310, 0.52, [r, K, r], 540, 31);
      break;
    case 6:
      p(n, -493, -125, -490, 902, -0.08, { print: "rays", pitch: 23, speed: 24 });
      for (let h = 0; h < 3; h++) {
        const v = (1370 - 228 * h) * u;
        d("flower", [a, s, r][h], 545, 200, -410 + 8 * h, v, v, 0.7 * h, -0.08 - h * 0.15, {
          radius: 8,
          spin: h % 2 ? 0.17 : -0.13
        });
      }
      d("flower", K, 539, 210, -361, 734 * u, 734 * u, 0.27, 0.064, {
        radius: 8,
        print: "dots",
        pitch: 27,
        spin: -0.13
      }), g(r, -304, -392, -222, 1810, 235, 0.21, -0.45, { radius: 115 }), g(K, -290, -396, -207, 1820, 181, 0.21, 0.16, { print: "steps", pitch: 84, speed: 19 }), f(a, -610, 320, -271, 244, 40, 0.2, 0.72, 0.042, -0.32);
      break;
    case 7:
      g(n, 0, 0, -460, 2400, 1650, 0.36, -0.07, { print: "warp", pitch: 128, speed: 19 });
      for (let h = 0; h < 7; h++) {
        const v = (1440 - 182 * h) * u;
        d(
          "ticket",
          [K, s, r][h % 3],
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
      p(r, 777, -390, -285, 460, -0.4), p(o, 695, -420, -229, 310, 0.089, { print: "dots", pitch: 27, opacity: 0.77 }), M(581, 338, -0.11, [a, K, s], 970, 53);
      break;
    case 8:
      g(n, 0, 0, -505, 2640, 1360, -0.3, -0.035, { print: "steps", pitch: 130, speed: 33 });
      for (let h = 0; h < 7; h++)
        d(
          "shard",
          [a, r, K, s, a, K, r][h],
          (h - 3) * 336,
          Math.sin(h * 1.4) * 265,
          -401 + h,
          672 * l,
          1555,
          -0.42,
          h % 2 ? -0.1 - h * 0.05 : h * 0.067,
          { print: h === 2 ? "stripes" : "solid" }
        );
      g(o, 0, -322, -175, 2380, 43, -0.15, 0.22, { print: "dash", pitch: 73 }), M(-415, 319, 0.18, [K, r, K], 940, 15);
      break;
    case 9:
      p(r, 641, -85, -488, 648, -0.06), p(a, -820, 411, -471, 425, -0.16);
      for (let h = 0; h < 10; h++)
        d(
          "wave",
          [s, n, K, s, a][h % 5],
          0,
          (h - 5) * 134,
          -432 + h,
          2450,
          451,
          0.17,
          h % 2 ? -0.08 - h * 0.047 : h * 0.062,
          { radius: h % 3 ? 82 : 32, pitch: 1240, speed: -17 }
        );
      g(K, -589, -166, -202, 755, 1210, 0.54, -0.44, { print: "dots", pitch: 27, opacity: 0.75 }), f(o, 525, 276, -185, 253, 25, 0.46, 0.74, 0.19, 0.48);
      break;
    case 10:
      g(n, 0, 0, -494, 2350, 1450, 0.17, -0.08, { print: "grid", pitch: 68, opacity: 0.7 });
      for (let h = 0; h < 15; h++) {
        const v = 550 + 345 * (1 + Math.cos(h * 1.42));
        g(
          [n, r, s, a, K][h % 5],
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
      f(r, -401, 322, -320, 428, 118, -1.3, 0.88, 0.02, 0.41), f(K, -401, 322, -319, 524, 25, 1.3, 0.87, 0.17, 0.35), p(K, 620, 266, -223, 236, 0.11, { print: "rays", pitch: 18, speed: -65 });
      break;
    case 11:
      for (let h = 0; h < 10; h++) {
        const v = (h % 5 - 2) * 435, x = h < 5 ? 334 : -334;
        g([s, a, r, n][h % 4], v, x, -436 + h, 421 * l, 646, 0, -0.04 - h % 5 * 0.115, { radius: 67 }), f(K, v, x, -311 + h, 201, 49, 0.5 * Math.PI * h, 0.48, 0.05 + h % 5 * 0.094, 0.175);
      }
      g(K, 0, 0, -197, 2500, 182, -0.09, 0.17, { print: "dots", pitch: 23 });
      break;
    case 12:
      for (let h = 0; h < 6; h++)
        f(
          [a, K, s, r, K, n][h],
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
        p(h % 3 ? K : r, (h - 3.5) * 280, -532 + 67 * m(h * 2), -173 + h, 241 + 66 * T(h), 0.045 * h);
      break;
    case 13:
      for (let h = 0; h < 8; h++) {
        const v = (h - 3.5) * 264, x = 166 - 84 * h + 150 * m(h * 0.9);
        g(_[h % 4], v, x - 503, -441 + h, 1390, 253 * l, E / 2, -0.045 * h - 0.02, { radius: 124 * l }), f(K, v, x + 68, -202 + h, 85, 11, 0, 0.5, 0.072 * h);
      }
      b(0, K, 367, 204, -0.16, "dots");
      break;
    case 14:
      for (const h of [-1, 1]) {
        b(h + 1, h === 1 ? r : s, h * 481, 496, 0.05), b(h + 2, K, h * 383, 43, 0.05, "dash");
        for (let v = 0; v < 9; v++)
          p(h === 1 ? n : a, (v - 4) * 252, h * 562 + 13 * v, -280 + v, 158, 0.024 + v * 0.044);
      }
      break;
    case 15:
      p(r, 0, 12, -436, 904, -0.04, { print: "rays", pitch: 15, speed: 8 }), p(s, 0, 0, -412, 563, -0.14), p(K, 0, 0, -407, 483, -0.28, { opacity: 0.59 });
      for (let h = 0; h < 8; h++)
        f(h % 2 ? K : a, 0, 0, -218 + h, 580 + h % 2 * 88, 21, h * E / 4, 0.093, 0.062 * h, 0.21);
      break;
    case 16:
      b(0, s, 0, 1600, 0.13, "grid");
      for (let h = 0; h < 7; h++)
        d(
          "wave",
          _[(h + 3) % 5],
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
        p(K, (h - 4) * 216, 298 + 104 * m(h * 1.2), -149, 18 + 13 * T(h), 0.06 * h);
      break;
    case 17:
      for (const h of [-1, 1]) {
        p(h === 1 ? s : n, 758 * h, 274 * h, -461, 562, -0.035);
        for (let v = 0; v < 6; v++)
          f(
            v % 2 ? K : r,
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
        p(a, 758 * h, 274 * h, -222, 123, 0.31);
      }
      b(1, K, -76, 63, 0.24, "stripes");
      break;
    case 18:
      for (const h of [-1, 1])
        b(h + 1, h > 0 ? r : s, 0, 319, h * 0.39), b(h + 4, K, h * 171, 36, h * 0.39, "dash"), b(h + 6, h > 0 ? a : n, -h * 235, 81, h * 0.39), d("ticket", K, h * 518, h * 345, -197, 609 * l, 306, -h * 0.28, 0.22, { radius: 95 });
      break;
    case 19:
      b(0, r, 0, 1800, 0, "check");
      for (let h = 0; h < 6; h++) {
        const v = (h - 2.5) * 345, x = h % 2 ? 1 : -1;
        g(_[h % 4], v, x * 524, -374 + h, 996, 272 * l, E / 2 + 0.08 * x, -0.05 - h * 0.065, {
          radius: 76
        }), d("shard", K, v + x * 23, x * 163, -219, 120 * u, 164, 0.1, 0.07 * h), p(K, v, x * 365, -182, 35, 0.11 + 0.063 * h);
      }
      break;
    case 20:
      p(s, 0, 0, -477, 1054, -0.05, { print: "dots", pitch: 39 });
      for (let h = 0; h < 16; h++) {
        const v = E * h / 8;
        p(
          _[(h + 1) % 5],
          1002 * T(v),
          653 * m(v),
          -379 + h,
          239 + 42 * T(5 * v),
          h % 2 ? -0.033 * h : 0.031 * h
        ), h % 2 === 0 && f(K, 1002 * T(v), 653 * m(v), -190, 167, 9, v + E * 0.6, 0.32, 0.028 * h);
      }
      break;
    case 21:
      for (let h = 0; h < 6; h++) {
        const v = (h % 3 - 1) * 681, x = h < 3 ? 338 : -338;
        g(_[h % 4], v, x, -460 + h, 643 * l, 632, 0.05, -0.06 * h - 0.04, { radius: 154 }), d("ticket", K, v, x, -288 + h, 582 * l, 570, 0.05, 0.06 * h, { radius: 133 }), p(K, v - 166, x + 175, -182, 58, 0.12 + h * 0.04, { print: "stripes", pitch: 16 });
      }
      break;
    case 22:
      for (let h = 0; h < 13; h++) {
        const v = E / 2 + (h - 6) * 0.184;
        g(_[h % 5], 865 * T(v), -747 + 865 * m(v), -450 + h, 1470, 186, v, -0.027 * h - 0.035, {
          radius: 89,
          print: h % 4 === 0 ? "stripes" : "solid",
          pitch: 22
        }), p(K, 1252 * T(v), -747 + 1252 * m(v), -191, 36, h * 0.042);
      }
      f(K, 0, -747, -201, 1080, 15, 0.22, 0.41, 0.08);
      break;
    case 23:
      for (let h = 0; h < 5; h++)
        f(_[h], 0, 558, -409 + h, 1194 - h * 81, h % 2 ? 26 : 73, E, 0.5, -0.07 * h - 0.03);
      for (let h = 0; h < 8; h++) {
        const v = (h - 3.5) * 242, x = 200 + 207 * (1 + T(h * 1.78));
        g(K, v, 674 - x / 2, -208, x, 6, E / 2, 0.038 * h), d("diamond", h % 2 ? a : K, v, 674 - x, -193, 107, 156, 0, 0.11 + 0.053 * h, { spin: 0.13 });
      }
      break;
  }
  if (i >= 24 && i < 40) {
    const h = i === 39 ? K : a;
    switch (i) {
      case 24:
      case 30:
        for (let v = 0; v < 4; v++)
          g(K, v % 2 ? 741 : -741, v < 2 ? 405 : -405, -185, 545, 21, 0.19, -0.036 - v * 0.113, {
            print: "dash",
            pitch: 42,
            speed: 31
          });
        break;
      case 26:
      case 37:
        for (let v = 0; v < 18; v++) {
          const x = (v - 8.5) * 98;
          g(v % 2 ? K : r, x, 412, -192 + v, 38 + 147 * (1 + m(v * 2.6)), 19, E / 2, 0.025 * v, {
            radius: 9
          });
        }
        break;
      case 27:
      case 34:
      case 36:
        for (let v = 0; v < 3; v++)
          d("wave", K, 0, v * 24 - 443, -184 + v, 2600, 106, 0.017, v * 0.065 + 0.06, {
            radius: 10,
            pitch: 417,
            speed: 18
          });
        break;
      case 28:
        for (let v = 0; v < 3; v++) f(K, -695, 17, -168, 481 + 41 * v, 9, 1.4 * v, 0.31, 0.038 * v, 0.44);
        break;
      case 32:
      case 39:
        for (let v = 0; v < 7; v++)
          g(
            K,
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
            g(K, v * (583 + x * 83), -364, -155 + x, 1142, 8, v * 0.92, 0.044 * x);
        break;
    }
    for (let v = 0; v < 12; v++) {
      const x = v * E / 6 + i * 0.51, A = (v % 3 ? 47 : 94) * u;
      d("diamond", v % 3 ? K : h, 690 * T(x), 423 * m(x), 45 + v, A, A, x, 0.045 * v, {
        spin: v % 2 ? 0.39 : -0.3
      });
    }
  }
  if (i >= 40) {
    const [h, v] = e.slice(6, 8);
    switch (i) {
      case 40:
        g(n, 0, 646, -527, 3300, 1140, 0.29, -0.02);
        for (let x = 0; x < 6; x++) {
          const A = -1040 + 409 * x, y = -537 + 145 * T(1.67 * x) + x * 25;
          p(_[x % 4], A, y, -420 + x, 412, -0.04 - 0.044 * x), f(K, A, y, -370 + x, 372, 9, 0.24, 0.43, 0.033 * x), g(K, A, 350 + x * 55, -295 + x, 641, 26, 0.29, 0.055 * x, { print: "dash", pitch: 101, speed: 22 });
        }
        for (let x = 0; x < 5; x++) {
          const A = 357 + x * 153;
          g(x % 2 ? K : r, A, 390 + x * 55, -294 + x, 385, 104, 0.29, -0.06 * x - 0.08, { radius: 52 });
        }
        break;
      case 41:
        p(v, -366, 230, -602, 695, -0.03, { opacity: 0.65 }), p(n, -234, 292, -591, 656, -0.07), p(K, -242, 298, -580, 618, -0.13, { print: "dots", pitch: 43 });
        for (let x = 0; x < 5; x++)
          f(
            [s, K, a, K, h][x],
            -88,
            638,
            -333 + x,
            990 + x * 48,
            x % 2 ? 12 : 39,
            3.33,
            0.49,
            -0.037 * (x + 1)
          );
        p(r, 757, 354, -188, 213, 0.041), f(K, 737, 353, -185, 257, 8, -0.43, 0.81, 0.09, 0.12);
        break;
      case 42:
        for (const x of [-1, 1]) {
          for (let A = 0; A < 4; A++)
            g(
              [a, K, r, s][A],
              x * 819,
              x * (462 + A * 75),
              -448 + A,
              1960,
              487,
              -0.46 + A * 0.114,
              -0.039 * (A + 1),
              { radius: 138 }
            );
          g(K, x * 630, x * 404, -305, 1486, 184, -0.25, 0.01, {
            print: "stripes",
            pitch: 45,
            radius: 92,
            speed: 13
          });
          for (let A = 0; A < 4; A++)
            g(
              A % 2 ? K : v,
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
          const A = 676 * x, y = -286 * x;
          p(x > 0 ? v : h, A, y, -451, 523, -0.04), p(x > 0 ? s : a, A, y, -442, 476, -0.12), p(K, A, y, -424, 430, -0.194, { print: "grid", pitch: 47 });
          for (let S = 0; S < 3; S++)
            f(K, A, y, -304 + S, 567 + 56 * S, S ? 6 : 19, x * 1.28 + S * 0.5, 0.56, S * 0.06, x * 0.111);
          g(K, 0, x * 388, -207, 1764, 14, -x * 0.176, 0.126, {
            print: "dash",
            pitch: 82,
            speed: x * 38
          });
        }
        break;
      case 44:
        for (const x of [-1, 1]) {
          g(x === 1 ? r : s, 0, x * 735, -539, 3320, 717, 0.09 * x, -0.03);
          for (let A = 0; A < 5; A++) {
            const y = [118, 26, 65, 15, 8][A];
            d(
              "wave",
              [x > 0 ? a : n, K, x > 0 ? h : v, K, K][A],
              0,
              x * (495 - A * 59),
              -451 + A,
              2920,
              227 + y * 2,
              0.081 * x,
              -0.04 - A * 0.064,
              { radius: y, pitch: 1664, speed: x * 3.1 }
            );
          }
        }
        break;
      case 45:
        for (let x = 0; x < 5; x++) {
          const A = 1032 - x * 143;
          p([v, r, K, a, n][x], 0, 12, -614 + x, A, -0.038 * (x + 1)), f(K, 0, 12, -595 + x, A - 39, 11, x * 1.8, 0.63, x * 0.042, x % 2 ? 0.13 : -0.15);
        }
        p(K, 0, 12, -498, 459, 0.01, { print: "rays", pitch: 41 });
        for (let x = 0; x < 12; x++) {
          const A = E * x / 6;
          g(K, 669 * T(A), 525 * m(A), -168 + x, 229, 16, A, x * 0.031, { radius: 8 });
        }
        break;
    }
    for (let x = 0; x < 12; x++) {
      const A = x * E / 6 + i * 0.8, y = (x % 3 === 0 ? 85 : 42) * u;
      d("diamond", x % 4 ? K : h, 704 * T(A), 411 * m(A), 7 + x, y, y, A, 0.04 * x, {
        spin: x % 2 ? 0.22 : -0.23
      });
    }
  }
  return c.map((h) => ({ ...h, opacity: (h.opacity ?? 1) * (h.print?.length ? 0.53 : h.z < -300 ? 0.68 : 0.78) }));
}
function Un(i, t, e) {
  const n = t * Math.min(e, 1 - e), r = (s) => {
    const a = (s + (i + 720) % 360 / 30) % 12;
    return Math.round(255 * (e - n * Math.max(-1, Math.min(a - 3, 9 - a, 1)))).toString(16).padStart(2, "0");
  };
  return "#" + r(0) + r(8) + r(4);
}
function kg(i) {
  const t = parseInt(i.slice(1), 16), e = t >> 16, n = t >> 8 & 255, r = t & 255, s = Math.max(e, n, r), a = s - Math.min(e, n, r);
  return { hue: ((a ? 60 * (s === e ? (n - r) / a : s === n ? 2 + (r - e) / a : 4 + (e - n) / a) : 0) + 360) % 360, range: a };
}
function Hg(i, t, e, n) {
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
    const d = e ? [e.dominant, ...e.palette].map(kg) : [], p = d.find((_) => _.range > 23), f = p?.hue ?? (n >>> 0) % 360, M = d.map((_) => ({ d: (_.hue - f + 540) % 360 - 180, r: _.range })).find((_) => _.r > 20 && Math.abs(_.d) > 14 && Math.abs(_.d) < 50)?.d ?? 32;
    s = f + [0, 9, -8, 5, -12, 3][i % 6], a = s + M, o = s - M * 0.89, c = s + M * 0.56, l = p?.range ? Math.min(0.76, 0.52 + p.range / 820) : 0.48;
  }
  const u = t === 4 ? s - 19 : c;
  return [
    Un(s, l, 0.895),
    Un(s, l, 0.772),
    Un(a, l + 0.03, 0.827),
    Un(o, l - 0.06, 0.797),
    Un(c, l - 0.13, 0.712),
    Un(u, 0.38, 0.455),
    Un(s, l, 0.562),
    Un(t === 4 ? a : c, l - 0.04, 0.596),
    Un(u, 0.37, 0.315)
  ];
}
function Gg(i, t = !1) {
  const e = i[0].index !== null, n = new Set(Object.keys(i[0].attributes)), r = new Set(Object.keys(i[0].morphAttributes)), s = {}, a = {}, o = i[0].morphTargetsRelative, c = new sn();
  let l = 0;
  for (let u = 0; u < i.length; ++u) {
    const d = i[u];
    let p = 0;
    if (e !== (d.index !== null))
      return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + u + ". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."), null;
    for (const f in d.attributes) {
      if (!n.has(f))
        return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + u + '. All geometries must have compatible attributes; make sure "' + f + '" attribute exists among all geometries, or in none of them.'), null;
      s[f] === void 0 && (s[f] = []), s[f].push(d.attributes[f]), p++;
    }
    if (p !== n.size)
      return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + u + ". Make sure all geometries have the same number of attributes."), null;
    if (o !== d.morphTargetsRelative)
      return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + u + ". .morphTargetsRelative must be consistent throughout all geometries."), null;
    for (const f in d.morphAttributes) {
      if (!r.has(f))
        return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + u + ".  .morphAttributes must be consistent throughout all geometries."), null;
      a[f] === void 0 && (a[f] = []), a[f].push(d.morphAttributes[f]);
    }
    if (t) {
      let f;
      if (e)
        f = d.index.count;
      else if (d.attributes.position !== void 0)
        f = d.attributes.position.count;
      else
        return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + u + ". The geometry must have either an index or a position attribute"), null;
      c.addGroup(l, f, u), l += f;
    }
  }
  if (e) {
    let u = 0;
    const d = [];
    for (let p = 0; p < i.length; ++p) {
      const f = i[p].index;
      for (let g = 0; g < f.count; ++g)
        d.push(f.getX(g) + u);
      u += i[p].attributes.position.count;
    }
    c.setIndex(d);
  }
  for (const u in s) {
    const d = hl(s[u]);
    if (!d)
      return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + u + " attribute."), null;
    c.setAttribute(u, d);
  }
  for (const u in a) {
    const d = a[u][0].length;
    if (d === 0) break;
    c.morphAttributes = c.morphAttributes || {}, c.morphAttributes[u] = [];
    for (let p = 0; p < d; ++p) {
      const f = [];
      for (let M = 0; M < a[u].length; ++M)
        f.push(a[u][M][p]);
      const g = hl(f);
      if (!g)
        return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + u + " morphAttribute."), null;
      c.morphAttributes[u].push(g);
    }
  }
  return c;
}
function hl(i) {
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
  const a = new t(s), o = new nn(a, e, n);
  let c = 0;
  for (let l = 0; l < i.length; ++l) {
    const u = i[l];
    if (u.isInterleavedBufferAttribute) {
      const d = c / e;
      for (let p = 0, f = u.count; p < f; p++)
        for (let g = 0; g < e; g++) {
          const M = u.getComponent(p, g);
          o.setComponent(p + d, g, M);
        }
    } else
      a.set(u.array, c);
    c += u.count * e;
  }
  return r !== void 0 && (o.gpuType = r), o;
}
const { sin: pe, cos: _e, PI: je } = Math;
function Vg() {
  const i = new li(1, 60, 24), t = i.attributes.position;
  for (let e = 0; e < t.count; e++) {
    const n = t.getX(e), r = t.getY(e), s = t.getZ(e), a = 0.8 + 0.207 * Math.cos(5 * Math.atan2(n, r)) * (1 - s * s);
    t.setXYZ(e, n * a, r * a, s * 0.42);
  }
  return i.computeVertexNormals(), i;
}
function fl(i) {
  const t = Array.from({ length: 65 }, (r, s) => {
    const a = s / 64, o = a * je * (i ? 3.4 : 2.23);
    return i ? new X(2 * a - 1, 0.224 * pe(o), 0.22 * _e(o)) : new X(0.78 * _e(o), 0.78 * pe(o), 0.9 * (a - 0.5));
  }), e = i ? 0.082 : 0.119, n = (r) => new li(e, 16, 12).translate(r.x, r.y, r.z);
  return Gg([
    new Qs(new Ko(t), 92, e, 16, !1),
    n(t[0]),
    n(t[64])
  ]);
}
function Wg() {
  const i = {
    bubble: new li(1, 48, 32),
    pearl: new li(1, 32, 20),
    hoop: new Js(0.804, 0.196, 20, 68),
    coil: fl(!1),
    curl: fl(!0),
    star: Vg(),
    strand: new $r(0.34, 1.32, 8, 16)
  };
  function t(e, n, r, s) {
    const a = new rn({
      defines: n === "bubble" ? { SOAP: 1 } : {},
      uniforms: { sugar: { value: new jt(r) }, alpha: { value: 1 } },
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
    }), o = new Me(i[n], a);
    return o.renderOrder = s, e.add(o), o;
  }
  return {
    make: t,
    dispose() {
      Object.values(i).forEach((e) => e.dispose());
    }
  };
}
function Xg(i, t, e, n, r) {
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
        const d = 1 - u.z / 1292;
        c.position.set(u.x * d, u.y * d, u.z), c.rotation.set(0.21 * Math.sin(a * 6e-3), 0.32 * u.jump, a * 28e-4 + u.jump);
        const p = Math.max(10, Math.min(32, r * 0.142));
        c.scale.setScalar(d * p * (l ? 0.47 - 0.068 * l : 1 + 0.19 * u.jump)), c.material.uniforms.alpha.value = o * u.alpha * (l ? (0.9 - 0.14 * l) * (0.15 + 0.85 * u.jump) : 1);
      });
    },
    dispose() {
      for (const a of s) a.material.dispose();
    }
  };
}
function qg(i, t, e, n, r, s, a) {
  const { make: o } = i, c = n % 2 ? 1 : -1, l = Math.min(1, Math.sqrt(r / 1480)), u = Array.from({ length: a >= 24 ? 10 : 14 }, (m, T) => {
    const E = T > 2 && T % 3 === 1, b = ["coil", "hoop", "curl", "star"], h = T < 3 ? b[(n + T + a) % 4] : T % 5 === 0 ? "star" : T % 4 === 0 ? "strand" : "pearl", v = o(t, h, s[[6, 7, 2, 3, 1][(n + T) % 5]], E ? 242 : 63 + T), x = T * 2.4 + n * 1.42 + a * 0.24, A = [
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
    ][a % 4], y = T < 3 ? A[T][0] * r * c : r * 0.462 * _e(x), S = T < 3 ? A[T][1] * c : 444 * pe(x), R = E ? 196 + T * 7 : T < 3 ? -132 + T * 49 : -180 + 22 * T, P = (T < 3 ? [278, 198, 147][T] : 23 + 23 * (1 + _e(x * 3.1))) * l * (a >= 24 ? 0.71 : 1);
    return { mesh: v, x: y, y: S, z: R, r: P, angle: x };
  }), d = Array.from(
    { length: a >= Ei ? 8 : 0 },
    (m, T) => o(t, "bubble", s[1 + T % 4], T % 3 === 0 ? 245 : 74 + T)
  ), p = Array.from(
    { length: 17 },
    (m, T) => o(
      e,
      T < 3 ? "hoop" : T % 4 === 0 ? "star" : "pearl",
      T === 1 ? "#fffafa" : s[[6, 7, 2, 3][T % 4]],
      105 + T
    )
  ), f = Array.from({ length: 4 }, () => [
    o(t, "star", s[7], 252),
    o(t, "pearl", "#fff7de", 253),
    o(t, "hoop", s[6], 142)
  ]);
  function g(m, T, E, b, h, v, x, A, y, S) {
    d.forEach((R, P) => {
      const B = b * (0.46 + 0.06 * (P % 3)) + P * 2.39 + n, L = P * je * 0.25 + a * 1.6, N = mt((m - 0.056 * P) / 0.48) * (1 - mt((E - 0.028 * P) / 0.66));
      if (R.visible = N > 1e-3, !R.visible) return;
      const O = (P % 3 === 0 ? 201 : -203) + S * 85 * _e(B), Y = 1 - O / 1292, D = r * (0.431 * _e(L) + S * 0.031 * pe(B)), k = 392 * pe(L) + S * 68 * _e(B * 0.92), F = A * Math.exp(-((D - v) ** 2 + (k - x) ** 2) / 279e3);
      R.position.set(D * Y, (k + F * 47) * Y, O);
      const z = l * Y * N * ([122, 49, 79, 48, 146, 39, 81, 61][P] + F * 12);
      R.scale.setScalar(z), R.material.uniforms.alpha.value = N * y;
    }), u.forEach(({ mesh: R, x: P, y: B, z: L, r: N, angle: O }, Y) => {
      const D = Y < 3 ? Ot((m - 0.17 - 0.13 * Y) / 0.56) : Ot((T - 0.042 * (Y - 3)) / 0.32), k = mt((E - 0.04 * (Y % 5)) / 0.68);
      if (R.visible = D > 0 && k < 1, !R.visible) return;
      const F = Kr(D, 0.9), z = pe(b * 0.93 + O), W = A * Math.exp(-((P - v) ** 2 + (B - x) ** 2) / 46e4), ot = 1 + W * 0.25 + h * 0.044;
      R.position.set(
        P * (1 + 0.32 * (1 - F) + k * 0.42) + 24 * z,
        B * (1 + 0.24 * (1 - F)) + 23 * _e(O + b) + W * 36,
        L + z * 49 + W * 126
      ), S && (R.position.x += S * r * 0.038 * _e(O + b * 0.67), R.position.y += S * 83 * pe(O + b * 0.69), R.position.z += S * 98 * pe(O + b * 0.55)), R.rotation.set(
        0.48 * z + 0.55,
        0.66 * _e(b * 0.72 + O) + 0.31 + 2 * (1 - F),
        O + b * (Y % 2 ? -0.23 : 0.34) + k * 1.6 + W * 0.53
      ), R.scale.setScalar(Math.max(0.01, N * F * (1 - k) * ot)), R.material.uniforms.alpha.value = y;
    }), f.forEach((R) => R.forEach((P) => P.visible = !1));
  }
  function M(m, T, E, b, h, v, x, A) {
    const [y, S, R] = f[m], P = (n + A) % 2 ? 1 : -1;
    y.material.uniforms.sugar.value.set(s[P === 1 ? 6 : 7]), R.material.uniforms.sugar.value.set(s[P === 1 ? 7 : 6]);
    const B = v * je, L = mt(v), N = pe(B), O = Math.max(h * 0.64, b * 0.55);
    for (const [Y, D] of [y, S].entries()) {
      const k = L - 0.13 * Y, F = h * (Y ? 0.079 : 0.189) * Kr(Ot(v * 2.8)) * (1 - mt((v - 0.55) / 0.45));
      D.visible = F > 0.1;
      const z = 100 + 52 * N, W = 1 - z / 1292;
      D.position.set((T + O * (2 * k - 1)) * W, (E + P * h * (0.65 + 0.24 * pe(k * je))) * W, z), D.rotation.set(pe(B * 2) * 0.7, _e(B) * 0.5, P * (k * 2.7 - 0.4)), D.scale.setScalar(F), D.material.uniforms.alpha.value = x;
    }
    R.visible = !0, R.position.set(T, E, -41 - 56 * L), R.rotation.set(P * (0.94 - 0.54 * N), 0.46 * _e(B), P * (0.24 - 0.43 * L)), R.scale.set(O * (0.68 + 0.94 * L), h * (0.58 + 0.73 * L), h * 0.55), R.material.uniforms.alpha.value = x * 0.74 * (1 - mt(v));
  }
  function _(m, T, E, b, h, v) {
    const x = jo(m), A = m === ui || m === mr;
    p.forEach((y, S) => {
      const R = S < 3, P = R ? 0.24 + S * 0.25 : (S - 3) / 14, B = S * 2.4 + T * 1.53, L = pe(je * Ot((T - 0.025 - P * 0.083) / 0.846)), N = x ? 322 + 136 * (S % 3) : 150 + 150 * (S % 3), O = tu(m, h, P, r);
      let Y = E * (P - 0.5), D = R ? 132 : N * pe(B), k = b * (P - 0.5), F = R ? 1.02 : B, z = 0.35 * pe(B), W = B, ot = R ? 139 : 20 + S % 5 * 11;
      if (Bo(m)) {
        const Et = B * 0.68 + h * T * 0.64;
        D = (R ? 238 : 192 + S % 4 * 66) * _e(Et), k += 131 * pe(Et), R && (ot = [102, 179, 129][S], F = 0.47 + 0.54 * pe(Et), z = 0.81 * _e(Et), W = 0.36 * Et);
      } else if (x)
        Y = R ? 0 : N * _e(B), D = R ? 0 : N * pe(B), R && (ot = Math.min(r * 0.46, 630), F = 0.19 * _e(B)), m === Di && (W = -B, ot *= 1.38 - 0.72 * T, z *= 1.8), m === yr && (Y = (S % 2 ? 1 : -1) * (R ? r * 0.36 * T : r * (0.09 + 0.31 * T)), D = R ? 0 : (P - 0.5) * 976, z = 1.14, ot *= 0.75), m === pn && (ot *= 0.52, Y += r * 0.14 * pe(2 * je * P), D += 132 * _e(2 * je * P));
      else if (m === pr || m === as) D = R ? 88 * _e(P * je) : D;
      else if (A) {
        const Et = (R ? S / 3 : P) * je * 2 + h * T * 2.55;
        Y = _e(Et) * r * 0.43, D = pe(Et) * 370, k = pe(Et) * 318, R && (ot = 236, F = m === ui ? 0.33 : 1.21);
      } else m === Ii || m === gr || m === _r ? (D = R ? 0 : 83 * pe(P * je * 4), W = h * je * P, F = R ? 0.45 : F) : m === Jr ? (D = (S % 2 ? 1 : -1) * (R ? 263 : 421), z = 1.16, F = 0.1) : m === os && (D = -173 + 68 * _e(P * je * 4), k += S % 2 ? 145 : -145, F = 1.31);
      Y += O.x * _e(v) + O.y * pe(v), D += O.y * _e(v) - O.x * pe(v), y.visible = L > 0.01, y.scale.setScalar(ot * (R ? 0.65 + 0.44 * L : L)), y.position.set(Y, D, k + O.z), y.rotation.set(F, z, W), y.material.uniforms.alpha.value = L * L * (R ? 0.69 : 0.95) * (1 - mt((T - 0.51) / 0.28));
    });
  }
  return {
    decorate: g,
    accent: M,
    passage: _,
    dispose() {
      for (const m of [...u.map((T) => T.mesh), ...d, ...p, ...f.flat()]) m.material.dispose();
    }
  };
}
function Yg(i, t) {
  const e = {
    paper: { value: new jt() },
    sun: { value: new jt() },
    ice: { value: new jt() },
    drift: { value: new qt() },
    time: { value: 0 },
    aspect: { value: 1 },
    light: { value: 0 }
  }, n = new rn({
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
  }), r = new Me(t, n);
  r.frustumCulled = !1, r.renderOrder = -2e3, i.add(r);
  const s = new jt();
  return {
    update(a, o, c, l, u, d, p, f) {
      e.paper.value.set(a[0]).lerp(s.set(o[0]), c), e.sun.value.set(a[1]).lerp(s.set(o[1]), c), e.ice.value.set(a[3]).lerp(s.set(o[3]), c), e.time.value = l, e.light.value = f, e.aspect.value = u, e.drift.value.set(d, p);
    },
    dispose() {
      n.dispose();
    }
  };
}
const { sin: se, cos: Ie } = Math;
function $g(i) {
  const t = new Zm({ canvas: i, antialias: !1, alpha: !1, powerPreference: "high-performance" }), e = new Hh(), n = new tn(46, 1, 10, 34e3), r = new Ni();
  let s;
  const a = Wg(), o = Yg(e, r);
  let c = [], l = [], u = null, d = "", p = !0, f = -1, g = -1, M = "", _ = [], m = [], T = -1, E = -1, b = [], h = -1, v = -1, x = 0, A = 1600, y = [], S = null;
  const R = (F) => {
    const z = new Bl(F);
    return z.colorSpace = ke, new Li({ map: z, transparent: !0, depthWrite: !1, depthTest: !1 });
  }, P = (F) => {
    F.map?.dispose(), F.dispose();
  };
  function B(F) {
    const z = new Ri(), W = y[F];
    e.add(z);
    const ot = l[F], Et = b[F] >= Ei, At = zg(b[F], A, ot).map((q) => ka(z, r, q)), J = [], nt = (q, ct) => {
      const st = R(q);
      J.push(st);
      const lt = new Me(r, st);
      return lt.renderOrder = ct, z.add(lt), lt;
    }, ft = y[F + 1]?.timeMs ?? 1 / 0, { glyphs: Ft, bottom: tt, em: j } = Dg(
      W,
      A,
      F,
      ot,
      b[F],
      d,
      S?.title ?? "",
      ft,
      p,
      E
    ), bt = Ft.map((q, ct) => {
      const st = nt(q.image, 200 + ct * 1e-3), lt = q.mark.held && p ? Ug() : void 0;
      lt && (st.geometry = lt.geometry);
      const Dt = new Me(
        st.geometry,
        new Li({
          map: st.material.map,
          color: ot[5],
          transparent: !0,
          depthTest: !1,
          depthWrite: !1
        })
      );
      return z.add(Dt), { ...q, mesh: st, shell: Dt, jelly: lt };
    }), U = !Et && b[F] >= ei ? sg(b[F], bt, A, j, ot, nt, z, a) : null, St = W.translation?.trim() ? Ig(W.translation.trim(), A, ot[8]) : null, it = St ? nt(St.image, 280) : null, _t = [];
    for (let q = 0; q < bt.length; ) {
      const ct = bt[q];
      let st = q, lt = 0, Dt = 0, ut = 0, Mt = 0, Ut = ct.end;
      for (; st < bt.length && bt[st].onset === ct.onset && bt[st].row === ct.row; )
        lt += bt[st].x, Dt += bt[st].y, ut += bt[st].depth, Mt += bt[st].rot, Ut = Math.max(Ut, bt[st].end), st++;
      _t.push({
        row: ct.row,
        depth: ut / (st - q),
        angle: Mt / (st - q),
        held: ct.mark.held,
        featured: ct.mark.key || ct.mark.held || !!ct.mark.repeat,
        span: Math.abs(bt[st - 1].x - ct.x) + (bt[st - 1].advance + ct.advance) * 0.5,
        x: lt / (st - q),
        y: Dt / (st - q),
        onset: ct.onset,
        end: Ut
      }), q = st;
    }
    const gt = Mu(_t, A, j, m[F], c[F].dir), Vt = Xg(a, z, gt, ot, j), Rt = bt.reduce((q, ct) => Math.max(q, ct.time), W.timeMs), Bt = Fg(bt, j, z, a, ot, F, r), ne = !Et && !U && F % 3 !== 2 && A > 820 ? au(W.text) : null, te = ne ? nt(ne.image, -144) : null, I = b[F] % 6, w = Array.from(
      { length: 4 },
      () => Array.from({ length: 3 }, (q, ct) => {
        const st = [K, ot[2], K][ct], lt = ["arc", "bar", "diamond", "wave", "circle", "tick"][I], Dt = j * (1.58 + 0.24 * ct);
        return ka(z, r, {
          shape: lt,
          color: st,
          x: 0,
          y: 0,
          w: Dt,
          h: lt === "wave" ? j * 0.23 : lt === "bar" ? 12 : Dt,
          z: 90 + ct,
          delay: -0.01,
          angle: ct * 2.1,
          radius: lt === "arc" ? 16 : lt === "wave" ? 7 : 5,
          pitch: j * 0.38,
          sweep: 0.21
        });
      })
    ), $ = new Ri();
    e.add($);
    const rt = qg(a, z, $, F, A, ot, b[F]), at = Array.from(
      { length: 9 },
      (q, ct) => ka($, r, {
        shape: "bar",
        color: ct % 3 === 0 ? K : ot[1 + ct % 4],
        x: 0,
        y: (ct - 4) * 121 + 29 * se(ct * 7 + F),
        z: -230 + ct * 23,
        w: A * (0.25 + 0.11 * (ct % 5)),
        h: [7, 14, 31, 10, 42][ct % 5],
        angle: 0,
        delay: -0.01,
        radius: 32,
        print: ct % 5 === 1 ? "stripes" : "solid",
        pitch: 20
      })
    );
    return {
      solo: Bt,
      guide: gt,
      first: _t[0],
      last: _t.at(-1),
      focus(q) {
        return gu(_t, q);
      },
      update(q, ct, st, lt, Dt) {
        const ut = lt ? ct.spacing : 1, Mt = jr(c, F, A, ut, ct.bank * lt), Ut = Mt.route, Ct = Dt - F;
        if ($.visible = !!lt && !Mt.deep && !Mt.drop && Ct > 0.04 && Ct < 0.96, $.visible) {
          const Nt = jr(c, F + 1, A, ut, 0);
          $.position.set((Mt.x + Nt.x) * 0.5, (Mt.y + Nt.y) * 0.5, (Mt.z + Nt.z) * 0.5), $.rotation.z = Math.atan2(Nt.y - Mt.y, Nt.x - Mt.x), rt.passage(
            Ut,
            Ct,
            Math.hypot(Nt.x - Mt.x, Nt.y - Mt.y),
            Nt.z - Mt.z,
            Mt.dir,
            $.rotation.z
          ), at.forEach((Wt, Pe) => {
            if (Mt.float || jo(Ut) || Ut === ui) {
              Wt.mesh.visible = !1;
              return;
            }
            const C = Ot((Ct - 0.05 - Pe % 4 * 0.048) / 0.76);
            Wt.animate(C * 1.22, 0, (C - 0.49) * 1.13 + 0.25, q * 1e-3, 0), Wt.mesh.position.x = A * ((Pe % 4 - 1.5) * 0.076 + (0.5 - C) * (0.31 + 0.11 * (Pe % 3))), Wt.mesh.material.uniforms.alpha.value = 0.73 * se(C * Math.PI) ** 2;
          });
        }
        const Tt = Ot(Ct), $t = Ut === Mr ? mt((Tt - 0.18) / 0.48) : 0, G = Math.max(W.timeMs, _t.at(-1)?.end ?? W.timeMs), pt = Math.max(420, Math.min(980, ft - G + 320)), dt = Ct <= 0 ? Ct : Ot((q - G) / pt), yt = _g(c, F, dt, ct.bank), ht = Ct < 0 ? c[F - 1] : void 0;
        if (ht?.route === _n && Ct > -1) {
          const Nt = 1 - Jl(1 + Ct);
          yt.z -= Nt * (c[F].z - ht.z) * ut * 1.12;
        }
        const et = lt && Mt.deep && Ut !== _n ? mt((Tt - 0.1) / 0.254) : 0, wt = lt ? yt.opacity : 1;
        z.position.set(Mt.x + lt * yt.x, Mt.y + lt * yt.y, Mt.z + lt * yt.z), z.rotation.set(lt * yt.rx, lt * yt.ry, Mt.roll + lt * yt.rz, "ZXY"), z.scale.setScalar(lt ? yt.scale : 1);
        const Ht = mu(y, F, q, ct.travel), { detail: ee, exit: Yt } = Ht, be = ht?.deep ? Math.max(Ht.enter, mt((1 + Ct - 0.115) / 0.53)) : Ht.enter, he = q * 1e-3 * lt, ue = lt * (ct.levity ?? 1) * (Et ? 1 : 0.53 * sc(c, Dt));
        if (ue) {
          const Nt = he * 0.84 + F * 1.82;
          z.position.y += ue * 21 * se(Nt), z.rotation.x += ue * 0.047 * Ie(Nt * 0.73), z.rotation.y += ue * 0.062 * se(Nt * 0.89);
        }
        const Te = F % 2 ? 1 : -1;
        z.visible = (!!lt || Ct === 0) && be > 0 && Yt < 1 && wt > 1e-3, z.renderOrder = Ct >= 0 ? 2 : 0, Ct < 0 && [Di, pn, _n].includes(c[F - 1]?.route) && (z.renderOrder = 3), $.renderOrder = 1;
        const Fi = (ct.expression ?? 1) * lt * mt(1 - Math.abs(Ct) * 1.98);
        if (Bt.animate(q, z.visible ? Fi : 0, wt * (1 - et)), !z.visible) return;
        const cs = lt * Ot(ct.follow) * Ot(ct.guidance ?? 1) * (ct.guideStar ?? 0.8);
        Vt.update(q, cs * mt(1 - Math.abs(Ct) * 1.86) * wt * (1 - et));
        const Wn = (ct.response ?? 1) * lt;
        let Tn = 0, hi = 0, vn = 0, An = 0;
        const Sr = [];
        for (let Nt = _t.length - 1; Nt >= 0; Nt--) {
          const Wt = _t[Nt], Pe = q - Wt.onset, C = Math.min(1090, 478 + 0.56 * (Wt.end - Wt.onset));
          if (Pe < 0 || Pe >= C || !Wn) continue;
          const H = Pe / C, Z = Math.sin(Math.PI * H) * (1 - H) ** 2;
          if (Tn += Wt.x * Z, hi += Wt.y * Z, vn += Z, An >= w.length || Wt.featured && Fi > 0.15) continue;
          Sr.push({ slot: An, anchor: Wt, p: H, alpha: wt * Ot(H * 14) * Ot(Wn) * (1 - Yt), index: Nt });
          const Q = w[An++];
          for (let V = 0; V < Q.length; V++) {
            const xt = Q[V], vt = xt.mesh;
            xt.animate(1, 1, 0, 0, 0);
            const It = 1 - (1 - H) ** 3, Lt = Math.min(1, 1.24 * Wn * (1 - Yt) * Math.min(1, H * 14) * (1 - H) ** 1.4), kt = V * 2.094 + F * 0.7 + It * 0.81;
            vt.material.uniforms.alpha.value = Lt * wt;
            const Gt = j * (0.47 + 0.69 * It);
            I === 0 ? (vt.position.set(Wt.x, Wt.y, 50), vt.rotation.z = kt, vt.scale.set(Gt * (1.52 + 0.28 * V) + (Wt.span - j) * 0.75, Gt * (1.52 + 0.28 * V), 1)) : I === 1 ? (vt.position.set(Wt.x + Te * (It - 0.44) * j * 0.76, Wt.y - j * (0.47 + 0.1 * V), 50), vt.rotation.z = 0.11 * Te, vt.scale.set(Wt.span * (1.18 - 0.24 * V) * Math.sin(H * Math.PI), 9, 1)) : I === 3 ? (vt.position.set(Wt.x, Wt.y - j * (0.58 + V * 0.094), 36), vt.scale.set(Wt.span * 1.15, j * 0.21, 1), vt.rotation.z = 0.055 * Te, vt.material.uniforms.ends.value.set(mt((H - 0.4) / 0.6), mt((H - V * 0.05) / 0.43)), vt.material.uniforms.shift.value = H * j) : I === 4 ? (vt.position.set(Wt.x + (V - 1) * Wt.span * 0.45, Wt.y + j * (It * 0.9 - 0.32), -14), vt.scale.setScalar(j * (0.34 + 0.27 * se(H * Math.PI)) * (1 + V * 0.18))) : I === 5 ? (vt.position.set(
              Wt.x + Wt.span * (It - 0.5) + (V - 1) * j * 0.35,
              Wt.y + j * (0.52 + 0.28 * se(H * Math.PI)),
              84
            ), vt.rotation.z = It * 2.9 + V * 0.66, vt.scale.setScalar(j * (0.17 + 0.16 * se(H * Math.PI)))) : (vt.position.set(Wt.x + Gt * Ie(kt), Wt.y + Gt * se(kt), 54), vt.rotation.z = kt, vt.scale.setScalar((0.12 + 0.25 * Math.sin(H * Math.PI)) * j));
          }
        }
        for (; An < w.length; An++) for (const Nt of w[An]) Nt.mesh.visible = !1;
        vn && (Tn /= vn, hi /= vn);
        const Er = Math.min(1, vn * 2 + Bt.light * 0.38) * Wn;
        rt.decorate(
          lt ? be : 1,
          lt ? ee : 1,
          lt ? Math.max(Yt, Tt * 0.93) : 0,
          he,
          st,
          Tn,
          hi,
          Er,
          wt,
          ue
        );
        for (const Nt of Sr) rt.accent(Nt.slot, Nt.anchor.x, Nt.anchor.y, Nt.anchor.span, j, Nt.p, Nt.alpha, Nt.index);
        for (const Nt of At) {
          if (Nt.animate(lt ? be : 1, lt ? ee : 1, Yt, he, st, Tn, hi, Er), ue && Nt.mesh.visible) {
            const Wt = Nt.mesh, Pe = he * 0.53 + 7e-3 * Wt.renderOrder + F;
            Wt.position.y += ue * (Wt.renderOrder > 0 ? 48 : 24) * se(Pe), Wt.position.z += ue * 47 * Ie(Pe), Wt.rotation.z += ue * 0.044 * se(Pe);
          }
          Nt.mesh.material.uniforms.alpha.value *= wt * (1 - et);
        }
        const Oi = _[F] || ct.style, br = Oi ? Oi - 1 : [0, 3, 2, 6, 7, 1, 5, 4, 10, 9, 11, 8][F % 12];
        if (bt.forEach((Nt, Wt) => {
          const Pe = Wt / Math.max(1, bt.length - 1), C = Nt.letter && !Oi ? 12 : Oi || !p ? br : Nt.mark.repeat ? 9 : Nt.mark.held ? 11 : Nt.mark.key ? 8 : br, H = Qm(
            Nt,
            q,
            j,
            C,
            (br * 3 + 5 + Math.floor(F / 8)) % 8,
            ft + 42 + Pe * Math.min(315, ct.travel * 0.24),
            !lt,
            ct.spring
          ), Z = Nt.mesh;
          if (Z.visible = Nt.shell.visible = !!H, !H) {
            Bt.echo(Wt, Nt, 0);
            return;
          }
          Bt.pose(Wt, Nt, H, q, ct.jelly ?? 1);
          const Q = ue * (Et ? 1 : 0.43), V = he * 1.36 + F * 0.886 + Nt.word * 1.44 + Nt.row, xt = Nt.depth * lt + Q * 57 * Ie(V * 0.72);
          if (Q) {
            const Zt = q - Nt.onset, ae = se(Math.PI * Ot(Zt / Math.min(1220, 580 + (Nt.end - Nt.onset) * 0.51))) ** 2;
            H.x += j * 0.032 * Q * Ie(V), H.y += j * Q * (0.096 * se(V) + 0.092 * ae * Wn), H.ry += 0.083 * Q * Ie(V), H.rz += 0.039 * Q * se(V * 0.88);
          }
          const vt = 1 - xt / 1292, It = Ut === yr ? mt((Tt - 0.07 - 0.16 * Math.abs(Pe - 0.5)) / 0.61) * lt : 0, Lt = $t * lt + et * 0.7, kt = Nt.x < 0 ? -1 : 1, Gt = lt * (0.08 * se(he * 1.3 + Nt.word) + 0.05 * Ie(Nt.row + F));
          if (Z.position.set(
            H.x * vt + kt * (Lt * 0.44 + It * 0.61) * A,
            H.y * vt + Lt * (H.y + j * 0.62 * se(F + Wt)),
            H.z + xt + Lt * 225 + se(It * Math.PI) * 182
          ), Z.scale.set(H.w * vt, H.h * vt, 1), Z.rotation.set(
            H.rx + Gt * 0.6,
            H.ry + Gt + (Lt * 1.1 - It * 1.36) * kt,
            H.rz + Lt * 0.26 * kt
          ), et) {
            const Zt = Ut === Fn ? 1.15 : Ut === ii ? -0.69 : 0.13;
            Z.rotation.z += Mt.dir * Zt * et, Z.position.y += et * (Ut === Mn ? 302 : j * 0.33 * se(Nt.word * 1.71));
          }
          Z.material.opacity = H.opacity * wt, Z.material.map.repeat.x = H.crop, Z.renderOrder = 200 + xt * 6e-3 + Wt * 1e-4, Bt.echo(Wt, Nt, q - Nt.time);
          const zt = Nt.shell;
          zt.position.copy(Z.position), zt.rotation.copy(Z.rotation), zt.scale.copy(Z.scale), zt.translateZ(-Math.min(29, j * 0.099)), zt.renderOrder = Z.renderOrder - 4e-5, zt.material.opacity = Z.material.opacity * 0.85;
        }), U?.animate(q, he, lt, be, Yt, wt * (1 - et), Er, st), te && ne) {
          const Nt = mt((q - Rt - 135) / 260), Wt = Math.min(365, A * 1.54 / ne.ratio);
          te.scale.set(Wt * ne.ratio, Wt, 1), te.position.set(A * Te * (0.09 * se(he * 0.67) - Yt * 0.2), Te * 424, -144), te.rotation.z = [0.098, 0.14, 0, 0.26, -0.13, 0][F % 6], te.material.opacity = wt * 0.27 * Nt * (1 - mt(Yt * 1.6));
        }
        if (it && St) {
          const Nt = mt((q - (_t[0]?.onset ?? W.timeMs) + 15) / 205), Wt = mt((q - ft + 70) / 310);
          it.position.set(A * 0.075 * (Nt - 1 + Wt) * Te, Math.max(-353, tt - 64), 14), it.scale.set(St.w, St.h * Nt * (1 - Wt), 1), it.rotation.z = Te * 0.028, it.material.opacity = wt * (1 - et) * Nt * (1 - Wt);
        }
      },
      dispose() {
        At.forEach((q) => q.dispose());
        for (const q of w) for (const ct of q) ct.dispose();
        U?.dispose(), Bt.dispose(), Vt.dispose(), rt.dispose(), bt.forEach((q) => {
          q.jelly?.geometry.dispose(), q.shell.material.dispose();
        }), J.forEach(P), at.forEach((q) => q.dispose()), e.remove(z, $);
      }
    };
  }
  const L = /* @__PURE__ */ new Map();
  function N() {
    L.forEach((F) => F.dispose()), L.clear();
  }
  function O(F, z) {
    if (!F || !z) return;
    const W = Math.min(devicePixelRatio, 2, Math.sqrt(33e5 / (F * z)));
    t.setSize(Math.round(F * W), Math.round(z * W), !1), n.aspect = F / z, n.updateProjectionMatrix();
    const ot = Math.min(1850, Math.round(1e3 * n.aspect));
    Math.abs(ot - A) > 24 && (N(), A = ot);
  }
  const Y = new X(), D = new X();
  function k(F, z, W, ot = 0, Et = !1, At = null) {
    const J = [
      W.guideIds,
      W.dropEnabled,
      W.dropHeight,
      W.deepEnabled,
      W.routeIds,
      W.layoutIds,
      W.styleIds,
      W.paletteIds
    ].join("|");
    if (J !== M || F !== S || u !== At || d !== (W.keywords ?? "") || p !== (W.expression ?? 1) > 0 || f !== W.depth || g !== W.route || T !== W.layout || E !== (Et ? 1 : W.reveal ?? 0) || W.palette !== h || W.splitChance !== v || W.maxParts !== x) {
      M = J, v = W.splitChance, x = W.maxParts, h = W.palette, N(), y = du(F, v, x), S = F, u = At, g = W.route;
      const dt = jl(F.trackKey);
      T = W.layout, E = Et ? 1 : W.reveal ?? 0, d = W.keywords ?? "", p = (W.expression ?? 1) > 0, f = W.depth, c = mg(
        y,
        dt,
        g,
        f,
        W.deepEnabled,
        W.routeIds,
        W.dropEnabled,
        W.dropHeight
      ), b = xg(y, dt, T, c, W.layoutIds);
      const yt = Gr(W.styleIds ?? [], dt ^ 17150), ht = Gr(W.paletteIds ?? [], dt ^ 32442);
      _ = y.map(() => yt());
      const et = Gr(
        W.guideIds?.length ? W.guideIds : vu.slice(1).map((wt, Ht) => Ht + 1),
        dt ^ 30095
      );
      m = y.map(() => et()), l = c.map((wt, Ht) => Hg(Ht, W.paletteIds?.length ? ht() : h, At, dt));
    }
    const { position: nt, active: ft, settling: Ft } = pu(y, z, W.travel, c, W.flightSpeed), tt = Et ? ft : nt, j = Et ? 0 : 1, bt = Ot(ot) * j * W.beat, U = W.bank * j, St = z * 1e-3 * j, it = eu(c, tt, A, j ? W.spacing : 1, U);
    gg(it, c, ft, A, W.spacing, U, Ft * j * (W.cameraSpring ?? 1));
    const _t = j * sc(c, tt) * (W.levity ?? 1);
    _t && (it.x += _t * A * 0.019 * se(St * 0.68), it.y += _t * 40 * Ie(St * 0.88), it.roll += _t * U * 0.073 * se(St * 0.72 + 0.4), it.pull += _t * (42 + 49 * se(St * 0.76)), it.swivel += _t * 0.094 * Ie(St * 0.62), it.tilt += _t * 0.064 * se(St * 0.72));
    const gt = { x: 0, y: 0, zoom: 0, yaw: 0, pitch: 0, roll: 0 }, Vt = j * (W.guidance ?? 1);
    let Rt = 0, Bt = 0, ne = 0, te = 0, I = 0;
    const w = z >= (y[ft].timeMs + (y[ft + 1]?.timeMs ?? 1 / 0)) * 0.5, $ = Math.max(0, ft - 1), rt = Math.min(y.length - 1, ft + (w ? 2 : 1));
    for (const [dt, yt] of L)
      (dt < $ || dt > rt) && (yt.dispose(), L.delete(dt));
    for (let dt = $; dt <= rt; dt++) {
      L.has(dt) || L.set(dt, B(dt));
      const yt = L.get(dt);
      yt.update(z, W, bt, j, tt);
      const ht = yt.focus(z + 30), et = mt(1 - Math.abs(dt - tt));
      Bt += et * yt.solo.light;
      const wt = j * (W.expression ?? 1) * et;
      let Ht = et;
      const ee = W.follow && Vt ? et * et * Vt * it.free : 0, Yt = ee ? yt.guide.frame(z) : null, be = Yt ? Ot(ee * Yt.strength) : 0;
      Rt += be * Ot(W.follow);
      let he = 0;
      if (wt && W.follow) {
        const ue = yt.solo.focus(z);
        he = Ot(wt * ue.strength);
        for (const Te of Object.keys(gt))
          gt[Te] += wt * ue[Te] * (1 - 0.24 * be);
        Ht *= 1 - 0.22 * wt * ue.strength;
      }
      if (Yt) {
        const ue = ee * (1 - 0.23 * he);
        gt.x += ue * Yt.x, gt.y += ue * Yt.y, gt.zoom += ue * Yt.zoom * (1 - 0.33 * he), gt.roll += ue * Yt.roll, gt.yaw += ue * Yt.yaw, gt.pitch += ue * Yt.pitch, Ht *= 1 - be;
      }
      ne += Ht * ht.x, te += Ht * ht.y, I += Ht * ht.sustain;
    }
    const at = j * (W.follow ?? 1) * (1 - 0.24 * _t);
    let q = 0, ct = 0;
    if (it.focus) {
      const dt = Math.floor(tt), yt = L.get(dt)?.last, ht = L.get(dt + 1)?.first, et = mt((it.u - 0.26) / 0.48);
      q = ((yt?.x ?? 0) * (1 - et) + (ht?.x ?? 0) * et) * it.focus * 0.85 * at, ct = ((yt?.y ?? 0) * (1 - et) + (ht?.y ?? 0) * et) * it.focus * 0.85 * at;
    }
    const st = 1 - 0.91 * Ot(Rt), lt = gt.x * at + q + it.free * (st * A * 0.014 * se(St * 0.89) + at * 0.237 * ne), Dt = gt.y * at + ct + it.free * (st * 15 * se(St * 0.73) + at * 0.32 * te), ut = it.roll + gt.roll * U * at;
    Y.set(it.x + lt * Ie(ut) - Dt * se(ut), it.y + Dt * Ie(ut) + lt * se(ut), it.z);
    const Ut = 1292 + (b[Math.round(tt)] >= ei ? 1 : 0) * 57 * mt(1 - 2 * Math.abs(tt - Math.round(tt))) + W.pull * (j * (st * (37 * Ie(St * 0.91) + 24 * se(St * 0.61)) + it.pull * (0.59 + 0.31 * W.spacing)) - at * (73 * I + gt.zoom)), Ct = gt.yaw * at + it.swivel + it.free * (st * 0.142 * se(St * 0.83) + at * ne / A * 0.16), Tt = gt.pitch * at + it.tilt + it.free * (st * j * 0.105 * Ie(St * 0.84) + at * te * 13e-5);
    D.set(Ct * Ie(ut) - Tt * se(ut), Ct * se(ut) + Tt * Ie(ut), 1).normalize();
    const $t = Ut >= 1068 ? Ut : 988 + 80 * Math.exp((Ut - 1068) / 80);
    n.position.copy(Y).addScaledVector(D, W.cameraSpring === 0 ? Math.max(988, Ut) : $t), n.up.set(-se(ut), Ie(ut), 0), n.lookAt(Y);
    const G = 46 + it.wide * j * Math.min(1, 0.55 + 0.45 * W.pull);
    n.fov !== G && (n.fov = G, n.updateProjectionMatrix());
    const pt = Math.floor(tt);
    j && (c[pt].deep || c[pt].drop) ? (s ?? (s = Bg(e))).frame(
      c[pt],
      c[pt + 1],
      tt - pt,
      W.spacing,
      l[pt],
      l[pt + 1],
      St,
      bt,
      A
    ) : s && W.deepEnabled === !1 && W.dropEnabled === !1 ? (s.dispose(), s = void 0) : s?.hide(), o.update(
      l[pt],
      l[pt + 1],
      mt(tt - pt),
      St,
      n.aspect,
      Y.x / A,
      Y.y / 1e3,
      bt * 0.35 + I * at + Bt * 0.64
    ), t.render(e, n);
  }
  return {
    draw: k,
    resize: O,
    clear: N,
    dispose() {
      N(), s?.dispose(), a.dispose(), o.dispose(), r.dispose(), t.dispose();
    }
  };
}
function Kg(i, t = {}) {
  const e = document.createElement("canvas");
  e.style.cssText = "display:block;width:100%;height:100%", i.appendChild(e);
  const n = $g(e), r = (s) => {
    s.preventDefault();
    try {
      t.onContextLost?.();
    } catch {
    }
  };
  return e.addEventListener("webglcontextlost", r), {
    canvas: e,
    resize: (s, a) => n.resize(s, a),
    draw: n.draw,
    clear: n.clear,
    setFont: (s) => {
      try {
        Lg(s);
      } catch {
      }
    },
    dispose: () => {
      e.removeEventListener("webglcontextlost", r), e.remove(), n.dispose();
    }
  };
}
export {
  Kg as createCandyEngine
};
