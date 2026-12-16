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
    const pts = Array.from({ length: Math.min(320, Math.round((w * h) / 3200)) }, () => ({
      x: r(), e: gauss(r) * 0.11, ph: r() * 7, sp: 0.2 + r() * 0.5,
      s: 2 + r() * 3.2, c: COLORS[Math.floor(r() * COLORS.length)],
    }));
    const f = (x, t) => 0.5 + 0.17 * Math.sin(2.2 * Math.PI * x + t * 0.16) + 0.07 * Math.sin(5 * x + t * 0.1);
    return (g, t) => {
      g.beginPath();
      for (let i = 0; i <= 80; i++) g.lineTo((i / 80) * w, (f(i / 80, t) - 0.11) * h);
      for (let i = 80; i >= 0; i--) g.lineTo((i / 80) * w, (f(i / 80, t) + 0.11) * h);
      g.closePath();
      g.fillStyle = "rgba(15,118,110,0.13)";
      g.fill();
      g.beginPath();
      for (let i = 0; i <= 120; i++) g.lineTo((i / 120) * w, f(i / 120, t) * h);
      g.strokeStyle = "rgba(31,58,95,0.75)";
      g.lineWidth = 1.5;
      g.stroke();
      for (const p of pts) {
        const x = p.x + 0.012 * Math.cos(t * p.sp + p.ph);
        dot(g, x * w, (f(x, t) + p.e + 0.03 * Math.sin(t * p.sp + p.ph)) * h, p.s, rgba(p.c, 0.8));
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
      const m = smooth((0.5 - 0.5 * Math.cos((t * 2 * Math.PI) / 32) - 0.1) / 0.8);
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
    const cols = [[0.07, 6], [0.5, 4], [0.93, 6]].map(([x, n]) =>
      Array.from({ length: n }, (_, i) => ({
        x: (x + (r() - 0.5) * 0.07) * w, y: ((i + 0.3 + r() * 0.4) / n) * h,
        s: 5 + r() * 7, c: COLORS[Math.floor(r() * COLORS.length)],
      }))
    );
    const edges = [];
    for (let ci = 0; ci < 2; ci++)
      for (const a of cols[ci]) {
        const n = 2 + Math.floor(r() * 2);
        for (let j = 0; j < n; j++) edges.push([a, cols[ci + 1][Math.floor(r() * cols[ci + 1].length)]]);
      }
    const parts = Array.from({ length: edges.length * 5 }, (_, i) => ({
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
    const period = 22, depth = 5;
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
        const tt = t + (i * period) / count + 9;
        const cycle = Math.floor(tt / period), u = tt % period;
        const key = `${i}:${cycle}`;
        if (!cache.has(key)) {
          if (cache.size > 40) cache.clear();
          cache.set(key, build(i, cycle));
        }
        const { root, edges, leaves } = cache.get(key);
        const fade = 1 - smooth((u - (period - 4)) / 4);
        const lv = (u / 12) * depth;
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
    const r = rng(55);
    const bins = w < 600 ? 21 : 35, bw = (w * 0.9) / bins, x0 = w * 0.05;
    const N = bins * 13;
    const stack = new Array(bins).fill(0);
    const pts = Array.from({ length: N }, (_, i) => {
      let b;
      do b = Math.round((bins - 1) / 2 + gauss(r) * (bins / 6));
      while (b < 0 || b >= bins);
      return { b, n: stack[b]++, t0: (i / N) * 26, c: COLORS[Math.floor(r() * COLORS.length)] };
    });
    const step = Math.min(bw * 0.85, (h * 0.75) / Math.max(...stack));
    const rad = Math.min(bw, step) * 0.4;
    return (g, t) => {
      const u = (t + 20) % 38;
      const fade = 1 - smooth((u - 34) / 4);
      for (const p of pts) {
        const k = (u - p.t0) / 2.6;
        if (k <= 0) continue;
        const ty = h - 12 - (p.n + 0.5) * step;
        const kk = Math.min(1, k);
        dot(g, x0 + (p.b + 0.5) * bw, -10 + (ty + 10) * kk * kk, rad, rgba(p.c, 0.8 * fade));
      }
    };
  },

  t3(w, h) {
    const r = rng(66);
    const s = Math.min(w, h);
    const wells = [
      { x: w * 0.3, y: h * 0.6, a: 1, sx: s * 0.42, sy: s * 0.28 },
      { x: w * 0.74, y: h * 0.38, a: 0.8, sx: s * 0.36, sy: s * 0.25 },
    ];
    const grad = (x, y) => {
      let gx = 0, gy = 0;
      for (const q of wells) {
        const e = q.a * Math.exp(-((x - q.x) ** 2) / (2 * (q.sx * 0.75) ** 2) - (y - q.y) ** 2 / (2 * (q.sy * 0.75) ** 2));
        gx += (e * (x - q.x)) / (q.sx * 0.75) ** 2;
        gy += (e * (y - q.y)) / (q.sy * 0.75) ** 2;
      }
      return [gx, gy];
    };
    const paths = Array.from({ length: w < 600 ? 14 : 28 }, () => {
      let x = r() * w, y = r() * h;
      const pts = [[x, y]];
      for (let i = 0; i < 160; i++) {
        const [gx, gy] = grad(x, y);
        const n = Math.hypot(gx, gy);
        const near = Math.min(...wells.map((q) => Math.hypot(x - q.x, y - q.y)));
        const len = Math.min(s * 0.012, near * 0.06);
        if (n > 1e-12) {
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
        for (let i = 1; i <= 7; i++) {
          const k = i * 0.2 * (1 + 0.025 * Math.sin(t * 0.3 + i));
          g.beginPath();
          g.ellipse(q.x, q.y, q.sx * k, q.sy * k, 0, 0, Math.PI * 2);
          g.strokeStyle = rgba("15,118,110", 0.38 - i * 0.035);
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
        dot(g, p.pts[head][0], p.pts[head][1], 5, rgba(p.c, 0.9 * fade));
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
      draw(g, still ? 12 : (performance.now() - t0) / 1000);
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
  const [kind, setKind] = useState(kinds[0]);
  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 -z-10 pointer-events-none opacity-[0.25]">
        <Canvas key={kind} kind={kind} />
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
