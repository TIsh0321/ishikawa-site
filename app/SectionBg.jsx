"use client";

import React, { useEffect, useRef, useState } from "react";

// ── セクション背景：データ科学を思わせる淡いアニメーション ──
//  p1 散布図と回帰曲線 / p2 クラスタリング / p3 患者の流れ
//  t1 決定木が育つ     / t2 分布ができていく / t3 勾配降下
const COLORS = [
  "232,93,117", "244,162,49", "58,160,214", "139,92,214",
  "46,171,120", "236,98,170", "15,118,110", "31,58,95",
];
const NAMES = {
  p1: "散布図と回帰曲線", p2: "クラスタリング", p3: "患者の流れ",
  t1: "決定木", t2: "分布", t3: "勾配降下",
};

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
const rgba = (c, a) => `rgba(${c},${a})`;
function dot(g, x, y, r, fill) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}

// 各関数は (w, h) を受け取り、時刻 t（秒）の1コマを描く関数を返す
const SCENES = {
  p1(w, h) {
    const r = rng(11);
    // 2つの層は同じ高さに重ね、点が混ざるようにする
    const strata = [
      { c: "58,160,214", f: (x, t) => 0.48 + 0.1 * (x - 0.5) + 0.21 * Math.sin(2.3 * Math.PI * x + 0.3 + t * 0.32) },
      { c: "236,98,170", f: (x, t) => 0.52 - 0.1 * (x - 0.5) - 0.21 * Math.sin(2.0 * Math.PI * x + 0.9 + t * 0.26) },
    ];
    for (const s of strata) {
      s.pts = Array.from({ length: Math.min(190, Math.round((w * h) / 5600)) }, () => ({
        x: r(), e: gauss(r) * 0.125, ph: r() * 7, sp: 0.8 + r() * 1.4, s: 2 + r() * 2.8,
      }));
    }
    // 単回帰（最小二乗直線）の係数
    const ols = (f, t) => {
      let sx = 0, sy = 0, sxx = 0, sxy = 0;
      const n = 61;
      for (let i = 0; i < n; i++) {
        const x = i / (n - 1), y = f(x, t);
        sx += x; sy += y; sxx += x * x; sxy += x * y;
      }
      const b = (n * sxy - sx * sy) / (n * sxx - sx * sx);
      return [(sy - b * sx) / n, b];
    };
    return (g, t) => {
      // 0 = 単回帰、1 = スプライン回帰（36秒で往復）
      const m = smooth((0.5 - 0.5 * Math.cos((t * 2 * Math.PI) / 36) - 0.08) / 0.84);
      for (const s of strata) {
        const [a, b] = ols(s.f, t);
        const fit = (x) => (1 - m) * (a + b * x) + m * s.f(x, t);
        g.beginPath();
        for (let i = 0; i <= 100; i++) g.lineTo((i / 100) * w, (fit(i / 100) - 0.075) * h);
        for (let i = 100; i >= 0; i--) g.lineTo((i / 100) * w, (fit(i / 100) + 0.075) * h);
        g.closePath();
        g.fillStyle = rgba(s.c, 0.11);
        g.fill();
        g.beginPath();
        for (let i = 0; i <= 140; i++) g.lineTo((i / 140) * w, fit(i / 140) * h);
        g.strokeStyle = rgba(s.c, 0.95);
        g.lineWidth = 1.8;
        g.stroke();
        for (const p of s.pts) {
          const x = p.x + 0.025 * Math.cos(t * p.sp + p.ph);
          dot(g, x * w, (s.f(x, t) + p.e + 0.055 * Math.sin(t * p.sp + p.ph)) * h, p.s, rgba(s.c, 0.75));
        }
      }
    };
  },

  p2(w, h) {
    const r = rng(22);
    const k = 6;
    const centers = Array.from({ length: k }, (_, i) => ({
      x: ((i % 3) + 0.25 + r() * 0.5) / 3, y: (Math.floor(i / 3) + 0.25 + r() * 0.5) / 2,
    }));
    const R = Math.min(w, h) * 0.075;
    const pts = Array.from({ length: Math.min(360, Math.round((w * h) / 2800)) }, () => ({
      x: r(), y: r(), k: Math.floor(r() * k), dx: gauss(r) * R, dy: gauss(r) * R,
      ph: r() * 7, sp: 0.15 + r() * 0.35, s: 2 + r() * 3,
    }));
    return (g, t) => {
      const m = smooth((0.5 - 0.5 * Math.cos((t * 2 * Math.PI) / 14) - 0.1) / 0.8);
      for (const p of pts) {
        const c = centers[p.k];
        const ax = p.x * w + 25 * Math.cos(t * p.sp + p.ph), ay = p.y * h + 25 * Math.sin(t * p.sp + p.ph);
        const bx = c.x * w + p.dx, by = c.y * h + p.dy;
        dot(g, ax + (bx - ax) * m, ay + (by - ay) * m, p.s, rgba(COLORS[p.k], 0.8));
      }
    };
  },

  p3(w, h) {
    const r = rng(33);
    const cols = [[0.06, 11], [0.35, 8], [0.65, 8], [0.94, 11]].map(([x, n]) =>
      Array.from({ length: n }, (_, i) => ({
        x: (x + (r() - 0.5) * 0.07) * w, y: ((i + 0.3 + r() * 0.4) / n) * h,
        s: 4 + r() * 6, c: COLORS[Math.floor(r() * COLORS.length)],
      }))
    );
    const edges = [];
    for (let ci = 0; ci < cols.length - 1; ci++)
      for (const a of cols[ci]) {
        const n = 2 + Math.floor(r() * 2);
        for (let j = 0; j < n; j++) edges.push([a, cols[ci + 1][Math.floor(r() * cols[ci + 1].length)]]);
      }
    const parts = Array.from({ length: edges.length * 8 }, (_, i) => ({
      e: edges[i % edges.length], ph: r(), sp: 0.035 + r() * 0.06, s: 2 + r() * 2.2,
    }));
    const at = (a, b, u) => {
      const mx = (a.x + b.x) / 2, v = 1 - u;
      return [
        v * v * v * a.x + 3 * v * v * u * mx + 3 * v * u * u * mx + u * u * u * b.x,
        v * v * v * a.y + 3 * v * v * u * a.y + 3 * v * u * u * b.y + u * u * u * b.y,
      ];
    };
    return (g, t) => {
      g.lineWidth = 0.9;
      for (const [a, b] of edges) {
        const mx = (a.x + b.x) / 2;
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y);
        g.strokeStyle = rgba(a.c, 0.25);
        g.stroke();
      }
      for (const p of parts) {
        const u = (p.ph + t * p.sp) % 1;
        const [x, y] = at(p.e[0], p.e[1], u);
        dot(g, x, y, p.s, rgba(p.e[0].c, 0.9 * Math.sin(Math.PI * u)));
      }
      for (const col of cols) for (const n of col) dot(g, n.x, n.y, n.s, rgba(n.c, 0.8));
    };
  },

  t1(w, h) {
    const count = Math.max(2, Math.round(w / 380));
    const period = 11, depth = 5;
    const cache = new Map();
    const build = (i, cycle) => {
      const r = rng(1000 + i * 97 + cycle * 13);
      const th = Math.min(h * 0.75, 440), span = (w / count) * 0.95;
      const root = { x: ((i + 0.3 + r() * 0.4) / count) * w, y: r() * (h - th) + 10, d: 0 };
      const edges = [], leaves = [];
      const grow = (n, width) => {
        if (n.d === depth || (n.d > 1 && r() < 0.2)) {
          leaves.push({ ...n, c: COLORS[Math.floor(r() * 7)] });
          return;
        }
        for (const side of [-1, 1]) {
          const c = { x: n.x + side * width * (0.2 + r() * 0.1), y: n.y + (th / depth) * (0.75 + r() * 0.35), d: n.d + 1 };
          edges.push([n, c]);
          grow(c, width / 2);
        }
      };
      grow(root, span);
      return { root, edges, leaves };
    };
    return (g, t) => {
      for (let i = 0; i < count; i++) {
        const tt = t + (i * period) / count + 4.5;
        const cycle = Math.floor(tt / period), u = tt % period;
        const key = `${i}:${cycle}`;
        if (!cache.has(key)) {
          if (cache.size > 40) cache.clear();
          cache.set(key, build(i, cycle));
        }
        const { root, edges, leaves } = cache.get(key);
        const fade = 1 - smooth((u - (period - 2)) / 2);
        const lv = (u / 5.5) * depth;
        g.lineWidth = 1.1;
        for (const [a, b] of edges) {
          const k = smooth(lv - a.d);
          if (k <= 0) continue;
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k);
          g.strokeStyle = rgba("31,58,95", 0.45 * fade);
          g.stroke();
          if (k >= 1) dot(g, b.x, b.y, 3, rgba("31,58,95", 0.6 * fade));
        }
        dot(g, root.x, root.y, 6, rgba("15,118,110", 0.9 * fade * smooth(u)));
        for (const l of leaves) {
          const k = smooth(lv - l.d);
          if (k > 0) dot(g, l.x, l.y, 4 + 4 * k, rgba(l.c, 0.9 * k * fade));
        }
      }
    };
  },

  t2(w, h) {
    const step = w < 600 ? 5.3 : 6.5, rad = step * 0.38;
    const x0 = w * 0.05, W = w * 0.9, base = h - 12, H = h * 0.7;
    const nCols = Math.floor(W / step), maxStack = Math.floor(H / step);
    const lgamma = (z) => {
      // Stirling 近似（z を大きい側へずらして精度を確保）
      let shift = 0, x = z;
      while (x < 7) { shift += Math.log(x); x += 1; }
      return (x - 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI) + 1 / (12 * x) - shift;
    };
    const lam = 4, kMax = 13;
    const pois = (k) => Math.exp(k * Math.log(lam) - lam - lgamma(k + 1));
    const pMax = pois(3.6);
    const normal = (u) => Math.exp(-((u - 0.5) ** 2) / (2 * 0.14 ** 2));
    const dists = [
      { dots: normal, line: normal },
      {
        dots: (u) => {
          const z = u * kMax, k = Math.floor(z);
          return Math.abs(z - k - 0.5) < 0.36 ? pois(k) / pMax : 0;
        },
        line: (u) => pois(Math.max(0, u * kMax - 0.5)) / pMax,
      },
    ];
    const r = rng(55);
    for (const d of dists) {
      d.groups = COLORS.map(() => []);
      for (let c = 0; c < nCols; c++) {
        const v = d.dots((c + 0.5) / nCols);
        if (v <= 0) continue;
        const count = Math.round(v * maxStack * (0.93 + r() * 0.1));
        for (let n = 0; n < count; n++)
          d.groups[Math.floor(r() * COLORS.length)].push({
            x: x0 + (c + 0.5) * step, y: base - (n + 0.5) * step, t0: (n / maxStack) * 6 + r() * 1.6,
          });
      }
    }
    const period = 19;
    return (g, t) => {
      const d = dists[Math.floor(t / period) % dists.length], u = t % period;
      const fade = 1 - smooth((u - 17) / 2);
      d.groups.forEach((list, ci) => {
        g.beginPath();
        for (const p of list) {
          const k = (u - p.t0) / 1.6;
          if (k <= 0) continue;
          const kk = Math.min(1, k), y = -10 + (p.y + 10) * kk * kk;
          g.moveTo(p.x + rad, y);
          g.arc(p.x, y, rad, 0, Math.PI * 2);
        }
        g.fillStyle = rgba(COLORS[ci], 0.8 * fade);
        g.fill();
      });
      // 積み終わったあとに、密度の近似線をゆっくり引く
      const prog = smooth((u - 9.3) / 4.5);
      if (prog > 0) {
        g.beginPath();
        const n = 500;
        for (let i = 0; i <= n * prog; i++) g.lineTo(x0 + (i / n) * W, base - d.line(i / n) * maxStack * step);
        g.strokeStyle = rgba("31,58,95", fade);
        g.lineWidth = 2;
        g.lineJoin = "round";
        g.stroke();
      }
    };
  },

  t3(w, h) {
    const r = rng(66);
    const s = Math.min(w, h);
    const wells = [
      [0.13, 0.3, 1], [0.3, 0.75, 0.9], [0.5, 0.27, 0.85], [0.68, 0.73, 1], [0.87, 0.32, 0.9],
    ].map(([x, y, a]) => ({ x: w * x, y: h * y, a, sx: Math.min(w * 0.13, s * 0.26), sy: Math.min(w * 0.09, s * 0.18) }));
    const grad = (x, y) => {
      let gx = 0, gy = 0;
      for (const q of wells) {
        const e = q.a * Math.exp(-((x - q.x) ** 2) / (2 * (q.sx * 0.75) ** 2) - (y - q.y) ** 2 / (2 * (q.sy * 0.75) ** 2));
        gx += (e * (x - q.x)) / (q.sx * 0.75) ** 2;
        gy += (e * (y - q.y)) / (q.sy * 0.75) ** 2;
      }
      return [gx, gy];
    };
    const paths = Array.from({ length: w < 600 ? 65 : 150 }, () => {
      let x = r() * w, y = r() * h;
      const pts = [[x, y]];
      for (let i = 0; i < 160; i++) {
        const [gx, gy] = grad(x, y);
        const n = Math.hypot(gx, gy);
        const near = Math.min(...wells.map((q) => Math.hypot(x - q.x, y - q.y)));
        const len = Math.min(s * 0.012, near * 0.06);
        if (n > 1e-300) {
          x -= (gx / n) * len;
          y -= (gy / n) * len;
        }
        pts.push([x, y]);
      }
      return { pts, ph: r(), sp: 0.035 + r() * 0.03, c: COLORS[Math.floor(r() * COLORS.length)] };
    });
    return (g, t) => {
      g.lineWidth = 1;
      for (const q of wells)
        for (let i = 1; i <= 5; i++) {
          const k = i * 0.22 * (1 + 0.025 * Math.sin(t * 0.3 + i));
          g.beginPath();
          g.ellipse(q.x, q.y, q.sx * k, q.sy * k, 0, 0, Math.PI * 2);
          g.strokeStyle = rgba("15,118,110", 0.42 - i * 0.055);
          g.stroke();
        }
      for (const p of paths) {
        const u = (p.ph + t * p.sp) % 1;
        const head = Math.floor(smooth(u / 0.9) * 160);
        const fade = Math.min(1, u * 8) * (1 - smooth((u - 0.88) / 0.12));
        g.beginPath();
        for (let i = Math.max(0, head - 45); i <= head; i++) g.lineTo(p.pts[i][0], p.pts[i][1]);
        g.strokeStyle = rgba(p.c, 0.55 * fade);
        g.lineWidth = 1.4;
        g.stroke();
        dot(g, p.pts[head][0], p.pts[head][1], 4, rgba(p.c, 0.9 * fade));
      }
    };
  },
};

function Canvas({ kind }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    const g = cv.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let draw, w = 0, h = 0, raf = 0, visible = false;
    const t0 = performance.now();
    const frame = () => {
      g.clearRect(0, 0, w, h);
      draw(g, still ? 15.5 : Math.max(0, (performance.now() - t0) / 1000));
    };
    const loop = () => {
      frame();
      raf = requestAnimationFrame(loop);
    };
    const resize = () => {
      const nw = cv.clientWidth, nh = cv.clientHeight;
      if (!nw || !nh || (nw === w && nh === h)) return;
      w = nw;
      h = nh;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = w * dpr;
      cv.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw = SCENES[kind](w, h);
      frame();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    // 画面に入っているときだけ動かす
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === visible) return;
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible && !still && draw) loop();
    });
    io.observe(cv);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [kind]);
  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 w-full h-full" />;
}

// 親の section には relative isolate overflow-hidden を付ける
export default function SectionBg({ kinds }) {
  // 読み込みごとにランダム（サーバー描画との不一致を避けるため、表示後に決める）
  const [kind, setKind] = useState(null);
  useEffect(() => {
    setKind(kinds[Math.floor(Math.random() * kinds.length)]);
  }, []);
  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 -z-10 pointer-events-none opacity-[0.25]">
        {kind && <Canvas key={kind} kind={kind} />}
      </div>
      <div className="absolute top-3 right-3 md:right-5 z-20 flex items-center gap-0.5 text-[10px] text-[#7f8ea0] opacity-50 hover:opacity-100 focus-within:opacity-100 transition-opacity" role="group" aria-label="背景デザインの切り替え">
        {kinds.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            title={NAMES[k]}
            aria-label={`背景デザイン ${NAMES[k]}`}
            aria-pressed={kind === k}
            className={`min-w-6 h-6 px-1 rounded-full leading-none transition-colors hover:text-[#0f766e] ${kind === k ? "bg-[#0f766e]/15 text-[#0f766e]" : ""}`}
          >
            {k.toUpperCase()}
          </button>
        ))}
      </div>
    </>
  );
}
