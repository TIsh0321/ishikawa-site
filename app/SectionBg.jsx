"use client";

import React, { useEffect, useRef, useState } from "react";

// ── セクション背景：データ科学を思わせる淡いアニメーション ──
//  p1 分布ができていく / p2 クラスタリング / p3 患者の流れ
//  t1 MCMC（Rコード）  / t2 散布図と回帰曲線 / t3 ベイズ更新（Rコード）
const COLORS = [
  "232,93,117", "244,162,49", "58,160,214", "139,92,214",
  "46,171,120", "236,98,170", "15,118,110", "31,58,95",
];
const NAMES = {
  p1: "分布", p2: "クラスタリング", p3: "患者の流れ",
  t1: "MCMC", t2: "散布図と回帰曲線", t3: "ベイズ更新",
};


// ── Rmarkdown 風：R のコードが1行ずつ書かれ、その進行に合わせて背景の図が育つ ──
const KEYWORDS = /^(function|for|if|else|in|while|return|TRUE|FALSE)$/;
const TOKEN = /(#.*$)|("[^"]*")|(\d*\.?\d+)|(<-)|([A-Za-z_.][A-Za-z0-9_.]*)(?=\()|([A-Za-z_.][A-Za-z0-9_.]*)|(\s+)|(.)/g;
function tokenize(line) {
  if (line.startsWith("```")) return [{ t: line, c: "127,142,160" }];
  const out = [];
  let m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(line)) && m[0] !== "") {
    let c = "31,58,95";
    if (m[1]) c = "127,142,160";
    else if (m[2]) c = "219,68,140";
    else if (m[3]) c = "214,128,20";
    else if (m[4]) c = "15,118,110";
    else if (m[5]) c = "36,128,184";
    else if (m[6] && KEYWORDS.test(m[6])) c = "122,76,200";
    out.push({ t: m[0], c });
  }
  return out;
}
function lgam(z) {
  let shift = 0, x = z;
  while (x < 7) { shift += Math.log(x); x += 1; }
  return (x - 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI) + 1 / (12 * x) - shift;
}
const betaPdf = (x, a, b) =>
  x <= 0 || x >= 1 ? 0 : Math.exp(lgam(a + b) - lgam(a) - lgam(b) + (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x));

// コードの打ち込みを管理する。lines は文字列の配列、cps は1秒あたりの文字数
function codeTyper(lines, cps = 34, pause = 0.22) {
  const toks = lines.map(tokenize);
  const start = [];
  let acc = 0;
  lines.forEach((l, i) => {
    start.push(acc);
    acc += l.length / cps + pause;
  });
  const total = acc;
  return {
    total,
    // i 行目を打ち終える時刻
    doneAt: (i) => start[i] + lines[i].length / cps,
    draw(g, t, x, y, fs, lh, alpha = 0.9, maxLines = Infinity) {
      g.font = `${fs}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
      g.textBaseline = "top";
      const cw = g.measureText("M").width;
      let last = -1, lastCol = 0;
      let newest = -1;
      toks.forEach((tk, i) => { if (t >= start[i]) newest = i; });
      const first = newest >= maxLines ? newest - maxLines + 1 : 0;
      toks.forEach((tk, i) => {
        if (t < start[i] || i < first) return;
        let left = Math.floor((t - start[i]) * cps), col = 0;
        for (const k of tk) {
          if (left <= 0) break;
          const str = k.t.slice(0, left);
          g.fillStyle = rgba(k.c, alpha);
          g.fillText(str, x + col * cw, y + (i - first) * lh);
          left -= k.t.length;
          col += k.t.length;
        }
        last = i;
        lastCol = Math.min(lines[i].length, Math.floor((t - start[i]) * cps));
      });
      // 点滅するカーソル
      if (last >= 0 && Math.floor(t * 2) % 2 === 0 && t < total + 2) {
        g.fillStyle = rgba("31,58,95", 0.7);
        g.fillRect(x + lastCol * cw + 1, y + (last - first) * lh + 1, cw * 0.6, fs);
      }
      return { cw, first };
    },
  };
}
// コードと図の配置（広い画面は左にコード・右に図、狭い画面は上にコード・下に図）
function codeLayout(w, h) {
  const narrow = w < 700;
  const fs = narrow ? 10 : 12.5;
  return narrow
    ? { fs, lh: fs * 1.7, cx: 16, cy: 222, plot: { x: 22, y: h * 0.53, w: w - 44, h: h * 0.36 } }
    : { fs, lh: fs * 1.75, cx: Math.max(20, w * 0.03), cy: 52, plot: { x: w * 0.5, y: h * 0.12, w: w * 0.45, h: h * 0.68 } };
}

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
  t2(w, h) {
    // 層別の回帰：データ点が少しずつ増えながら、単回帰 → スプライン回帰へ
    // 点の位置と現れる順番は、読み込みごと・1周ごとにランダム
    const L = codeLayout(w, h);
    const code = codeTyper([
      "```{r sample}",
      "library(splines)",
      "x <- runif(n); y <- f(x, g) + rnorm(n, 0, .12)",
      "d <- data.frame(x, y, g)       # g: 2 strata",
      "```",
      "",
      "```{r fit}",
      "for (k in c(1, 3, 5, 8)) {",
      "  fit <- lm(y ~ ns(x, df = k) * g, data = d)",
      "  lines(x, predict(fit), col = g)",
      "}",
      "```",
    ]);
    // 2つの層は同じ高さに重ね、点が混ざるようにする
    const strata = [
      { c: "58,160,214", f: (x, t) => 0.48 + 0.1 * (x - 0.5) + 0.21 * Math.sin(2.3 * Math.PI * x + 0.3 + t * 0.32) },
      { c: "236,98,170", f: (x, t) => 0.52 - 0.1 * (x - 0.5) - 0.21 * Math.sin(2.0 * Math.PI * x + 0.9 + t * 0.26) },
    ];
    const period = 34, nMax = Math.min(190, Math.round((w * h) / 5600));
    const tFirst = code.doneAt(1), tGrow = 23; // 最初の点が出る時刻と、増え続ける秒数
    const seed = Math.floor(Math.random() * 1e9);
    const sample = (cycle) => {
      const r = rng(seed + cycle * 7919);
      for (const s of strata)
        s.pts = Array.from({ length: nMax }, (_, i) => ({
          x: r(), e: gauss(r) * 0.125, ph: r() * 7, sp: 0.8 + r() * 1.4, s: 2 + r() * 2.8,
          // はじめはまばらに、だんだん速く増える
          t0: tFirst + tGrow * Math.pow((i + r()) / nMax, 0.6),
        }));
    };
    // 現れている点から求める単回帰（最小二乗直線）の係数。k は点の重み
    const ols = (pts) => {
      let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
      for (const { x, y, k } of pts) {
        n += k; sx += k * x; sy += k * y; sxx += k * x * x; sxy += k * x * y;
      }
      const den = n * sxx - sx * sx;
      if (den < 1e-6) return [n > 0 ? sy / n : 0.5, 0];
      const b = (n * sxy - sx * sy) / den;
      return [(sy - b * sx) / n, b];
    };
    let current = -1;
    const f = (g, t) => {
      const u = t % period, cycle = Math.floor(t / period);
      if (cycle !== current) {
        sample(cycle);
        current = cycle;
      }
      const fade = 1 - smooth((u - (period - 3)) / 3);
      const kc = smooth((u - code.doneAt(7)) / 1.2) * fade;
      const m = smooth((u - code.doneAt(7)) / 16); // 0 = 単回帰、1 = スプライン回帰
      let count = 0;
      for (const s of strata) {
        const shown = [];
        for (const p of s.pts) {
          const k = smooth((u - p.t0) / 0.7);
          if (k <= 0) continue;
          shown.push({
            x: p.x + 0.025 * Math.cos(t * p.sp + p.ph),
            y: s.f(p.x, t) + p.e + 0.055 * Math.sin(t * p.sp + p.ph),
            k, s: p.s,
          });
        }
        count += shown.length;
        if (kc > 0) {
          const [a, b] = ols(shown);
          const fit = (x) => (1 - m) * (a + b * x) + m * s.f(x, t);
          g.beginPath();
          for (let i = 0; i <= 100; i++) g.lineTo((i / 100) * w, (fit(i / 100) - 0.075) * h);
          for (let i = 100; i >= 0; i--) g.lineTo((i / 100) * w, (fit(i / 100) + 0.075) * h);
          g.closePath();
          g.fillStyle = rgba(s.c, 0.11 * kc);
          g.fill();
          g.beginPath();
          for (let i = 0; i <= 140; i++) g.lineTo((i / 140) * w, fit(i / 140) * h);
          g.strokeStyle = rgba(s.c, 0.95 * kc);
          g.lineWidth = 1.8;
          g.stroke();
        }
        // 現れるときは少し大きく、すぐに元の大きさへ
        for (const p of shown) dot(g, p.x * w, p.y * h, p.s * (1 + 1.2 * (1 - p.k)), rgba(s.c, 0.75 * p.k * fade));
      }
      const cl = code.draw(g, u, L.cx, L.cy, L.fs, L.lh, 0.9 * fade);
      if (kc > 0.05) {
        g.fillStyle = rgba("127,142,160", 0.9 * kc);
        g.fillText(`## n = ${count}, df = ${(1 + 7 * m).toFixed(1)}`, L.cx, L.cy + (12 - cl.first) * L.lh);
      }
    };
    f.still = 27;
    return f;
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
    // 各点は、それぞれの周期（およそ13〜25秒）でゆっくり漂う
    const rd = rng(34), amp = Math.min(26, Math.min(w, h) * 0.035);
    for (const n of cols.flat())
      Object.assign(n, {
        hx: n.x, hy: n.y, ax: amp * (0.6 + rd() * 0.4), ay: amp * (0.6 + rd() * 0.4),
        wx: 0.25 + rd() * 0.23, wy: 0.25 + rd() * 0.23, px: rd() * 7, py: rd() * 7,
      });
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
      for (const col of cols)
        for (const n of col) {
          n.x = n.hx + n.ax * Math.sin(t * n.wx + n.px);
          n.y = n.hy + n.ay * Math.sin(t * n.wy + n.py);
        }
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
    // マルコフ連鎖モンテカルロ（Metropolis-Hastings）
    const L = codeLayout(w, h), P = L.plot;
    const code = codeTyper([
      "```{r mcmc}",
      "# Metropolis-Hastings",
      "target <- function(x, y) {",
      "  .6 * dnorm(x, -1, .8) * dnorm(y, -.5, .8) +",
      "  .4 * dnorm(x, 1.6, .6) * dnorm(y, 1.2, .7)",
      "}",
      "chain <- matrix(0, 1500, 2)",
      "for (i in 2:1500) {",
      "  prop <- chain[i-1, ] + rnorm(2, 0, .7)",
      "  a <- target(prop[1], prop[2]) /",
      "       target(chain[i-1, 1], chain[i-1, 2])",
      "  chain[i, ] <- if (runif(1) < a) prop else chain[i-1, ]",
      "}",
      "plot(chain, type = \"l\"); hist(chain[, 1])",
      "```",
    ]);
    const dens = (x, y) =>
      0.6 * Math.exp(-((x + 1) ** 2) / (2 * 0.64) - ((y + 0.5) ** 2) / (2 * 0.64)) / 0.64 +
      0.4 * Math.exp(-((x - 1.6) ** 2) / (2 * 0.36) - ((y - 1.2) ** 2) / (2 * 0.49)) / 0.42;
    const X0 = -3, X1 = 4, Y0 = -2.8, Y1 = 3.2;
    const sx = (x) => P.x + ((x - X0) / (X1 - X0)) * P.w;
    const sy = (y) => P.y + P.h - ((y - Y0) / (Y1 - Y0)) * P.h;
    // 連鎖を先に計算しておく
    const r = rng(77), N = 1500, chain = [[-2.2, 2.4]];
    let acc = 0;
    for (let i = 1; i < N; i++) {
      const [x, y] = chain[i - 1];
      const px = x + gauss(r) * 0.7, py = y + gauss(r) * 0.7;
      if (r() < dens(px, py) / dens(x, y)) { chain.push([px, py]); acc++; } else chain.push([x, y]);
    }
    const GX = 44, GY = 34;
    let dmax = 0;
    for (let i = 0; i < GX; i++) for (let j = 0; j < GY; j++) dmax = Math.max(dmax, dens(X0 + ((i + 0.5) / GX) * (X1 - X0), Y0 + ((j + 0.5) / GY) * (Y1 - Y0)));
    const period = 34, tRun = code.doneAt(12) - 1.5, speed = 120;
    const f = (g, t) => {
      const u = t % period;
      const fade = 1 - smooth((u - (period - 3)) / 3);
      code.draw(g, u, L.cx, L.cy, L.fs, L.lh, 0.9 * fade);
      // 目標分布（コードを書き始めるとすぐに現れる）
      const kd = smooth((u - 0.3) / 1.2) * fade;
      if (kd > 0)
        for (let i = 0; i < GX; i++)
          for (let j = 0; j < GY; j++) {
            const d = dens(X0 + ((i + 0.5) / GX) * (X1 - X0), Y0 + ((j + 0.5) / GY) * (Y1 - Y0)) / dmax;
            g.fillStyle = rgba("15,118,110", 0.5 * d * kd);
            g.fillRect(sx(X0) + (i * P.w) / GX, sy(Y1) + P.h - ((j + 1) * P.h) / GY, P.w / GX + 0.6, P.h / GY + 0.6);
          }
      // 軸
      g.strokeStyle = rgba("31,58,95", 0.3 * kd);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(P.x, P.y); g.lineTo(P.x, P.y + P.h); g.lineTo(P.x + P.w, P.y + P.h);
      g.stroke();
      const n = Math.max(0, Math.min(N, Math.floor((u - tRun) * speed)));
      if (n > 1) {
        for (let i = 0; i < n; i++) {
          const k = i / N;
          g.fillStyle = rgba(`${Math.round(219 - 161 * k)},${Math.round(68 + 92 * k)},${Math.round(140 + 74 * k)}`, 0.4 * fade);
          g.beginPath();
          g.arc(sx(chain[i][0]), sy(chain[i][1]), 2.1, 0, Math.PI * 2);
          g.fill();
        }
        g.beginPath();
        for (let i = Math.max(0, n - 40); i < n; i++) g.lineTo(sx(chain[i][0]), sy(chain[i][1]));
        g.strokeStyle = rgba("31,58,95", 0.55 * fade);
        g.lineWidth = 1.2;
        g.stroke();
        dot(g, sx(chain[n - 1][0]), sy(chain[n - 1][1]), 5, rgba("219,68,140", 0.95 * fade));
        // x の周辺分布（ヒストグラム）
        const bins = new Array(30).fill(0);
        for (let i = 0; i < n; i++) bins[Math.min(29, Math.max(0, Math.floor(((chain[i][0] - X0) / (X1 - X0)) * 30)))]++;
        const bm = Math.max(...bins, 1);
        g.fillStyle = rgba("31,58,95", 0.3 * fade);
        bins.forEach((c, i) => g.fillRect(P.x + (i * P.w) / 30 + 1, P.y + P.h - (c / bm) * P.h * 0.18, P.w / 30 - 2, (c / bm) * P.h * 0.18));
      }
      // 出力（走り終えたら現れる）
      const ko = smooth((u - (tRun + N / speed)) / 1);
      if (ko > 0) {
        g.font = `${L.fs}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
        g.textBaseline = "top";
        g.fillStyle = rgba("127,142,160", 0.9 * ko * fade);
        g.fillText(`## acceptance rate: ${(acc / N).toFixed(2)}`, L.cx, L.cy + 15 * L.lh);
      }
    };
    f.still = 22;
    return f;
  },

  p1(w, h) {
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
    // 二峰性の混合正規分布（最大値が1になるようにそろえる）
    const mixRaw = (u) => 0.58 * Math.exp(-((u - 0.3) ** 2) / (2 * 0.085 ** 2)) + 0.42 * Math.exp(-((u - 0.7) ** 2) / (2 * 0.1 ** 2));
    const mixMax = mixRaw(0.3);
    const mixture = (u) => mixRaw(u) / mixMax;
    const expo = (u) => Math.exp(-4.2 * u);
    // 正規 → ポアソン → 指数 → 混合正規 の順にくり返す
    const dists = [
      { dots: normal, line: normal },
      {
        dots: (u) => {
          const z = u * kMax, k = Math.floor(z);
          return Math.abs(z - k - 0.5) < 0.36 ? pois(k) / pMax : 0;
        },
        line: (u) => pois(Math.max(0, u * kMax - 0.5)) / pMax,
      },
      { dots: expo, line: expo },
      { dots: mixture, line: mixture },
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
    // ベイズ更新：データ生成 → 逐次更新 → 要約 → 作図まで、複数チャンクの R プログラム
    const L = codeLayout(w, h), P = L.plot;
    const lines = [
      "```{r setup}",
      "library(tidyverse)",
      "set.seed(2026)",
      "n <- 60; theta_true <- 0.65",
      "y <- rbinom(n, 1, theta_true)",
      "```",
      "",
      "```{r sequential-update}",
      "update <- function(prior, y) {",
      "  list(a = prior$a + y,",
      "       b = prior$b + 1 - y)",
      "}",
      "post <- vector(\"list\", n + 1)",
      "post[[1]] <- list(a = 2, b = 2)",
      "for (i in seq_len(n)) {",
      "  post[[i + 1]] <- update(post[[i]], y[i])",
      "}",
      "```",
      "",
      "```{r summary}",
      "theta <- seq(0, 1, length = 200)",
      "dens <- map(post, ~ dbeta(theta, .x$a, .x$b))",
      "mu <- map_dbl(post, ~ .x$a / (.x$a + .x$b))",
      "lo <- map_dbl(post, ~ qbeta(.025, .x$a, .x$b))",
      "hi <- map_dbl(post, ~ qbeta(.975, .x$a, .x$b))",
      "```",
      "",
      "```{r plot}",
      "ggplot(tibble(i = 0:n, mu, lo, hi)) +",
      "  geom_ribbon(aes(i, ymin = lo, ymax = hi)) +",
      "  geom_line(aes(i, mu)) +",
      "  geom_hline(yintercept = theta_true, lty = 2)",
      "```",
    ];
    const at = (re) => lines.findIndex((l) => re.test(l));
    const iY = at(/^y <- rbinom/), iLoopEnd = at(/post\[\[i \+ 1\]\]/) + 1, iSummary = at(/^hi <- /), iPlot = lines.length - 2;
    const code = codeTyper(lines, 46, 0.18);
    const maxLines = Math.max(8, Math.floor(((w < 700 ? P.y - 6 : h - 24) - L.cy) / L.lh) - 1);

    const r = rng(88), NOBS = 60, ys = [];
    const ab = [[2, 2]];
    for (let i = 0; i < NOBS; i++) {
      const y = r() < 0.65 ? 1 : 0;
      ys.push(y);
      const [a, b] = ab[i];
      ab.push([a + y, b + 1 - y]);
    }
    const M = 120, YMAX = 9;
    const curves = ab.map(([a, b]) => Array.from({ length: M + 1 }, (_, i) => Math.min(YMAX, betaPdf(i / M, a, b))));
    const stat = ab.map(([a, b]) => {
      const mu = a / (a + b), sd = Math.sqrt((a * b) / ((a + b) ** 2 * (a + b + 1)));
      return [mu, Math.max(0, mu - 1.96 * sd), Math.min(1, mu + 1.96 * sd)];
    });
    const topH = P.h * 0.3, base2 = P.y + P.h * 0.9, dh = P.h * 0.5;
    const sx = (x) => P.x + x * P.w;
    const sy = (v) => base2 - (v / YMAX) * dh;
    const ty = (v) => P.y + topH - v * topH;
    const tx = (i) => P.x + (i / NOBS) * P.w;
    const [fm, fl, fh] = stat[NOBS];
    const period = 42, rate = 3.4, tRun = code.doneAt(iLoopEnd) - 1.2;
    const f = (g, t) => {
      const u = t % period;
      const fade = 1 - smooth((u - (period - 3)) / 3);
      code.draw(g, u, L.cx, L.cy, L.fs, L.lh, 0.9 * fade, maxLines);
      const k = Math.max(0, Math.min(NOBS, Math.floor((u - tRun) * rate)));
      const ks = smooth((u - code.doneAt(iY)) / 1.2) * fade;   // 観測データ
      const ku = smooth((u - tRun) / 1.2) * fade;              // 事後分布の更新
      const kt = smooth((u - code.doneAt(iSummary)) / 1.5) * fade; // 要約（平均と信用区間）
      const kp = smooth((u - code.doneAt(iPlot)) / 1.2) * fade;    // 作図の仕上げ

      // 観測データ（0/1）
      if (ks > 0) {
        const by = base2 + 22, step = P.w / NOBS;
        for (let i = 0; i < NOBS; i++) dot(g, P.x + (i + 0.5) * step, by, Math.min(3.2, step * 0.38), ys[i] ? rgba("15,118,110", 0.85 * ks * (i < k ? 1 : 0.35)) : rgba("219,68,140", 0.7 * ks * (i < k ? 1 : 0.35)));
      }
      if (ku > 0) {
        // 下段：事後分布の更新
        g.strokeStyle = rgba("31,58,95", 0.3 * ku);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(P.x, P.y + topH + 16); g.lineTo(P.x, base2); g.lineTo(P.x + P.w, base2);
        g.stroke();
        g.setLineDash([4, 5]);
        g.strokeStyle = rgba("219,68,140", 0.55 * ku);
        g.beginPath();
        g.moveTo(sx(0.65), P.y + topH + 16); g.lineTo(sx(0.65), base2);
        g.stroke();
        g.setLineDash([]);
        const path = (arr) => {
          g.beginPath();
          for (let i = 0; i <= M; i++) g.lineTo(sx(i / M), sy(arr[i]));
        };
        for (let j = 0; j < k; j += 5) {
          path(curves[j]);
          g.strokeStyle = rgba("31,58,95", 0.16 * ku);
          g.lineWidth = 1;
          g.stroke();
        }
        path(curves[k]);
        g.lineTo(sx(1), sy(0));
        g.lineTo(sx(0), sy(0));
        g.fillStyle = rgba("15,118,110", 0.15 * ku);
        g.fill();
        path(curves[k]);
        g.strokeStyle = rgba("15,118,110", 0.95 * ku);
        g.lineWidth = 2;
        g.stroke();
        // 95% 信用区間（現在の事後分布の両端）
        if (kt > 0) {
          g.strokeStyle = rgba("31,58,95", 0.45 * kt);
          g.lineWidth = 1;
          for (const v of [stat[k][1], stat[k][2]]) {
            g.beginPath();
            g.moveTo(sx(v), base2); g.lineTo(sx(v), base2 - dh * 0.35);
            g.stroke();
          }
        }
      }
      // 上段：事後平均と 95% 信用区間の推移（ggplot の ribbon + line）
      if (kt > 0) {
        g.strokeStyle = rgba("31,58,95", 0.3 * kt);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(P.x, P.y); g.lineTo(P.x, P.y + topH); g.lineTo(P.x + P.w, P.y + topH);
        g.stroke();
        if (k > 0) {
          g.beginPath();
          for (let i = 0; i <= k; i++) g.lineTo(tx(i), ty(stat[i][2]));
          for (let i = k; i >= 0; i--) g.lineTo(tx(i), ty(stat[i][1]));
          g.closePath();
          g.fillStyle = rgba("58,160,214", 0.2 * kt);
          g.fill();
          g.beginPath();
          for (let i = 0; i <= k; i++) g.lineTo(tx(i), ty(stat[i][0]));
          g.strokeStyle = rgba("31,58,95", 0.85 * kt);
          g.lineWidth = 1.6;
          g.stroke();
        }
      }
      if (kp > 0) {
        g.setLineDash([4, 5]);
        g.strokeStyle = rgba("219,68,140", 0.6 * kp);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(P.x, ty(0.65)); g.lineTo(P.x + P.w, ty(0.65));
        g.stroke();
        g.setLineDash([]);
      }
      // 出力
      const ko = smooth((u - (tRun + NOBS / rate)) / 1);
      if (ko > 0) {
        const cl = code.draw(g, u, -9999, -9999, L.fs, L.lh, 0);
        g.font = `${L.fs}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
        g.textBaseline = "top";
        g.fillStyle = rgba("127,142,160", 0.9 * ko * fade);
        g.fillText(`## [1] ${fm.toFixed(3)}   (95% CrI ${fl.toFixed(2)}-${fh.toFixed(2)})`, L.cx, L.cy + (lines.length - cl.first) * L.lh);
      }
    };
    f.still = 36;
    return f;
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
      draw(g, still ? draw.still ?? 15.5 : Math.max(0, (performance.now() - t0) / 1000));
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
export default function SectionBg({ kinds, initial = kinds[0] }) {
  const [kind, setKind] = useState(initial);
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
