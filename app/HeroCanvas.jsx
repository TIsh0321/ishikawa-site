"use client";

import React, { useEffect, useRef } from "react";

// ── ヒーロー背景：読み込みごとに3種からランダムに表示 ──
//  a: 光のにじみ（モネの色の小さな色斑がゆっくり漂う）
//  b: 点描の呼吸（約1割の点が白く光りながら大きさが1割増えて戻る）
//  c: 動くネットワーク（白基調、ハブを持つ淡いネットワーク）
export default function HeroCanvas({ mode }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, DPR, t = 0, raf = 0;
    const mouse = { x: 0.5, y: 0.5 };
    const pal = { navySoft: "140,160,185", tealSoft: "110,170,160", navy: "31,58,95", teal: "15,118,110", gold: "196,160,90" };
    const monet = { sky: "96,152,210", cloud: "240,246,252", grass: "118,168,98", lilac: "168,150,205", yellow: "228,205,110" };
    const seeded = (s) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
    // 速度は物ごとにばらつかせ、平均で1.5倍（0.75〜2.25倍）
    const spd = () => 1.5 * (0.5 + Math.random());
    const bright = ["232,93,117", "244,162,49", "58,160,214", "139,92,214", "46,171,120", "236,98,170", "15,118,110", "31,58,95"];
    let blobs = [], dots = [], net = [];

    function init() {
      const ra = seeded(7);
      blobs = [];
      for (let i = 0; i < 90; i++) {
        const y = ra(), x = ra(); let c, a;
        if (y < 0.6) { const k = ra(); c = k < 0.4 ? monet.cloud : k < 0.55 ? monet.lilac : monet.sky; a = k < 0.4 ? 0.3 : 0.18; }
        else { const k = ra(); c = k < 0.14 ? monet.yellow : k < 0.26 ? monet.lilac : monet.grass; a = k < 0.14 ? 0.24 : 0.17; }
        blobs.push({ c, r: 0.04 + ra() * 0.08, a, x, y, k: 1.5 * (0.5 + ra()), sx: 0.00007 + ra() * 0.00008, sy: 0.00007 + ra() * 0.00008, ph: ra() * 6.28 });
      }
      dots = []; const n = Math.round((W * H) / 5200);
      for (let i = 0; i < n; i++) dots.push({ x: Math.random() * W, y: Math.random() * H, r: (0.8 + Math.random() * 1.8) * 1.3 * (0.7 + Math.random() * 0.6), ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.8, c: bright[Math.floor(Math.random() * bright.length)], k: spd(), vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.12, pulse: Math.random() < 0.1 });
      net = []; const nn = Math.round((W * H) / 3200);
      for (let i = 0; i < nn; i++) { const hub = Math.random() < 0.09 * 1.3;
        net.push({ k: spd(), x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * (hub ? 0.09 : 0.18), vy: (Math.random() - 0.5) * (hub ? 0.09 : 0.18), r: hub ? 3.4 + Math.random() * 2.4 : 0.7 + Math.random() * 1.9, hub, reach: hub ? 2.1 : 1, c: bright[Math.floor(Math.random() * bright.length)] }); }
    }
    function resize() {
      const w = cv.clientWidth, h = cv.clientHeight;
      // スマホのアドレスバー開閉のような小さな高さ変化では、点の配置を作り直さない
      const rebuild = w !== W || Math.abs(h - H) > 150;
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = w; H = h; cv.width = W * DPR; cv.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (rebuild) init();
    }
    function drawA() {
      ctx.clearRect(0, 0, W, H);
      const base = ctx.createLinearGradient(0, 0, 0, H);
      base.addColorStop(0, "rgba(200,222,245,.75)"); base.addColorStop(0.55, "rgba(236,243,250,.6)"); base.addColorStop(1, "rgba(208,228,200,.7)");
      ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
      for (const b of blobs) {
        const x = (b.x + Math.sin(t * b.sx * b.k * 1.5 + b.ph) * 0.05) * W, y = (b.y + Math.cos(t * b.sy * b.k * 1.5 + b.ph) * 0.04) * H, r = b.r * Math.max(W, H);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${b.c},${b.a})`); g.addColorStop(0.55, `rgba(${b.c},${b.a * 0.45})`); g.addColorStop(1, `rgba(${b.c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
      }
      const rx = Math.min(W * 0.42, 520), ry = Math.min(H * 0.36, 300);
      ctx.save(); ctx.translate(W / 2, H * 0.5); ctx.scale(1, ry / rx);
      const veil = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      veil.addColorStop(0, "rgba(255,255,255,.78)"); veil.addColorStop(0.6, "rgba(255,255,255,.55)"); veil.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = veil; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 6.283); ctx.fill(); ctx.restore();
    }
    function drawB() {
      ctx.clearRect(0, 0, W, H);
      const mx = mouse.x * W, my = mouse.y * H;
      for (const d of dots) {
        d.x += (d.vx + (mx - d.x) * 0.00004) * d.k; d.y += (d.vy + (my - d.y) * 0.00004) * d.k;
        if (d.x < -5) d.x = W + 5; if (d.x > W + 5) d.x = -5; if (d.y < -5) d.y = H + 5; if (d.y > H + 5) d.y = -5;
        if (d.pulse) {
          const s = 0.5 + 0.5 * Math.sin(t * 0.0004 * d.sp * d.k + d.ph); const [r0, g0, b0] = d.c.split(",").map(Number);
          const col = `${Math.round(r0 + (255 - r0) * s)},${Math.round(g0 + (255 - g0) * s)},${Math.round(b0 + (255 - b0) * s)}`; const r = d.r * (1 + 0.1 * s);
          const glow = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, r * 6);
          glow.addColorStop(0, `rgba(${col},${0.55 * s})`); glow.addColorStop(1, `rgba(${col},0)`);
          ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(d.x, d.y, r * 6, 0, 6.283); ctx.fill();
          ctx.fillStyle = `rgba(${col},${0.3 + 0.7 * s})`; ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, 6.283); ctx.fill(); continue;
        }
        ctx.fillStyle = `rgba(${d.c},.5)`; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.283); ctx.fill();
      }
    }
    function drawC() {
      ctx.clearRect(0, 0, W, H);
      const link = Math.min(110, Math.max(80, W * 0.07)), L2 = link * link;
      for (const d of net) { d.x += d.vx * d.k; d.y += d.vy * d.k; if (d.x < 0 || d.x > W) d.vx *= -1; if (d.y < 0 || d.y > H) d.vy *= -1; }
      for (let i = 0; i < net.length; i++) { const a = net[i];
        for (let j = i + 1; j < net.length; j++) { const b = net[j]; const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          const reach = Math.max(a.reach, b.reach), R2 = L2 * reach * reach;
          if (d2 < R2) { const hubLine = a.hub || b.hub; ctx.lineWidth = hubLine ? 0.9 : 0.6; ctx.strokeStyle = `rgba(${hubLine ? (a.hub ? a.c : b.c) : a.c},${(1 - d2 / R2) * (hubLine ? 0.16 : 0.1)})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } } }
      for (const d of net) { ctx.fillStyle = `rgba(${d.c},${d.hub ? 0.5 : 0.4})`; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.283); ctx.fill(); }
    }
    const draw = { a: drawA, b: drawB, c: drawC }[mode];
    function frame(now) { t = now; draw(); if (!reduce) raf = requestAnimationFrame(frame); }
    // 静止表示のときは、画面サイズが変わったら1フレームだけ描き直す
    function onResize() { resize(); if (reduce) draw(); }
    const onMove = (e) => { mouse.x = e.clientX / window.innerWidth; mouse.y = e.clientY / window.innerHeight; };
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove);
    resize(); frame(performance.now());
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); window.removeEventListener("pointermove", onMove); };
  }, [mode]);
  return <canvas ref={ref} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />;
}

