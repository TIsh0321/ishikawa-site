"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { allPapers, isMe } from "./publications";
import { HERO_IMAGES } from "./heroImages";

// ── パレット ──
//  紺 #1f3a5f（見出し・フッター） / ティール #0f766e（リンク・ホバー・バッジ・透かし）
//  基調は白と淡いグレイ #f2f4f7。本文 #2b3742、補助文 #5b6975、ラベル #7f8ea0 / #93a0af

// スクロールで要素がふわりと現れる
function Reveal({ children, delay = 0, className = "" }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && (setShown(true), io.unobserve(el)),
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? "translateY(0)" : "translateY(20px)",
        transition: `opacity 1s ease ${delay}ms, transform 1s ease ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

// ── ヒーロー背景：読み込みごとに3種からランダムに表示 ──
//  a: 光のにじみ（モネの色の小さな色斑がゆっくり漂う）
//  b: 点描の呼吸（約1割の点が白く光りながら大きさが1割増えて戻る）
//  c: 動くネットワーク（白基調、ハブを持つ淡いネットワーク）
function HeroCanvas({ mode }) {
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

// ── タイプD：白黒写真。1枚はゆっくりズームイン＋移動、複数枚はクロスフェードのスライドショー ──
const KB_MOVES = [["-2.5%", "-1.5%"], ["2.5%", "-1%"], ["-2%", "1.5%"], ["2%", "1.2%"]];
function HeroSlides({ images }) {
  const [cur, setCur] = useState(0);
  const [prev, setPrev] = useState(null);
  useEffect(() => {
    if (images.length < 2) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = setInterval(() => setCur((c) => { setPrev(c); return (c + 1) % images.length; }), 12000);
    return () => clearInterval(id);
  }, [images.length]);
  useEffect(() => {
    if (prev === null) return;
    const id = setTimeout(() => setPrev(null), 2200);
    return () => clearTimeout(id);
  }, [prev]);
  // 新しい写真は上に重ねてフェードイン。前の写真は下に残し、フェード完了後に外す
  const slide = (i) => {
    const [x, y] = KB_MOVES[i % KB_MOVES.length];
    return (
      <div key={i} className="hero-fade absolute inset-0">
        <img
          src={images[i]}
          alt=""
          className="hero-kb absolute inset-0 w-full h-full object-cover"
          style={{ filter: "grayscale(1)", "--kb-x": x, "--kb-y": y, "--kb-dur": images.length > 1 ? "40s" : "90s" }}
        />
      </div>
    );
  };
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#f2f4f7]" aria-hidden="true">
      {prev !== null && slide(prev)}
      {slide(cur)}
      {/* 文字が読めるよう暗い紺をかぶせ、下端は次のセクションへなじませる */}
      <div className="absolute inset-0 bg-[#0b1626]/55" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0b1626]/60 via-[#0b1626]/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-white" />
    </div>
  );
}

// 折りたたみ表示（クリックで開閉）
function Fold({ label, children, open = false }) {
  return (
    <details open={open} className="group border-t border-b border-black/10">
      <summary className="flex items-center justify-between cursor-pointer list-none [&::-webkit-details-marker]:hidden py-4 px-1 text-sm text-[#1f3a5f] hover:text-[#0f766e] transition">
        <span>{label}</span>
        <span aria-hidden="true" className="text-lg leading-none text-[#0f766e] group-open:rotate-45 transition-transform">＋</span>
      </summary>
      <div className="border-t border-black/10">{children}</div>
    </details>
  );
}

// 著者名（石川本人は太字）
function Authors({ names, className = "" }) {
  return (
    <p className={className}>
      {names.map((n, i) => (
        <span key={i}>
          {isMe(n) ? <b className="font-bold text-[#1f3a5f]">{n}</b> : n}
          {i < names.length - 1 ? ", " : ""}
        </span>
      ))}
    </p>
  );
}

// 5件ずつ表示し、ページ番号で次へ送る
function Pager({ items, perPage = 5, render }) {
  const [page, setPage] = useState(1);
  const pages = Math.ceil(items.length / perPage);
  const go = (n) => setPage(Math.min(pages, Math.max(1, n)));
  const btn = "min-w-8 h-8 px-2 text-xs rounded border transition ";
  return (
    <div>
      <ul>{items.slice((page - 1) * perPage, page * perPage).map(render)}</ul>
      {pages > 1 && (
        <nav className="flex flex-wrap items-center justify-center gap-1.5 py-5 border-t border-black/10" aria-label="ページ送り">
          <button onClick={() => go(page - 1)} disabled={page === 1} className={btn + "border-black/10 text-[#5b6975] hover:border-[#0f766e] hover:text-[#0f766e] disabled:opacity-30 disabled:pointer-events-none"} aria-label="前へ">‹</button>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button key={n} onClick={() => go(n)} aria-current={n === page ? "page" : undefined}
              className={btn + (n === page ? "bg-[#0f766e] border-[#0f766e] text-white" : "border-black/10 text-[#5b6975] hover:border-[#0f766e] hover:text-[#0f766e]")}>
              {n}
            </button>
          ))}
          <button onClick={() => go(page + 1)} disabled={page === pages} className={btn + "border-black/10 text-[#5b6975] hover:border-[#0f766e] hover:text-[#0f766e] disabled:opacity-30 disabled:pointer-events-none"} aria-label="次へ">›</button>
        </nav>
      )}
    </div>
  );
}

export default function Home() {
  // ヒーローの背景は読み込みごとにランダム。画像があるときだけ D（白黒写真）も候補に入る
  const [mode, setMode] = useState(null);
  useEffect(() => {
    const pool = HERO_IMAGES.length ? ["a", "b", "c", "d"] : ["a", "b", "c"];
    setMode(pool[Math.floor(Math.random() * pool.length)]);
  }, []);
  const left = mode === "d";
  const interests = ["医療情報学", "医療政策", "医療経済", "臨床疫学"];

  const profile = [
    {
      en: "RESEARCH",
      title: "研究",
      body:
        "医療情報学を軸に、レセプトや電子カルテなどの実データを用いて、医療の利用や医療機関どうしの連携のようすを調べています。医療機関のつながりをネットワークとして捉える分析にも取り組んでいます。多様な組織やステークホルダーの方々と、データを介して対話を重ねることにも関心があります。",
    },
    {
      en: "EDUCATION",
      title: "教育",
      body:
        "データサイエンス、公衆衛生・疫学、医療経営、経済にわたる科目を担当しています。実際のデータに触れながら、問いの立て方から分析、結果の解釈までを学生と一緒に考える授業に取り組んでいます。",
    },
    {
      en: "ENGAGEMENT",
      title: "政策・社会への提言",
      body:
        "分析から得られた知見が、政策や現場の議論の材料になることを目指しています。多様な立場の方々と考えを交わす機会を大切にしています。",
    },
  ];

  const concurrent = [
    "旭川医科大学 社会医学講座 客員准教授",
    "自治医科大学 データサイエンスセンター 客員研究員",
    "北海道大学 大学院保健科学研究院 客員准教授",
    "東京大学 大学院医学系研究科 客員研究員",
  ];

  const pastPositions = [
    { year: "2026", text: "旭川医科大学 社会医学講座 講師" },
    { year: "2025", text: "OECD 雇用労働社会問題局（DELSA）（短期職員）" },
    { year: "2018 – 2025", text: "医療経済研究機構 研究員、主任研究員を経て主席研究員" },
    { year: "2017 – 2018", text: "北海道大学 大学院保健科学研究院 助教／特任助教" },
  ];

  const committees = [
    { year: "2026 –", text: "北海道公衆衛生学会 評議員、編集委員" },
    { year: "2026 –", text: "国立社会保障・人口問題研究所 社会保障費の総合的な把握と統計の向上に資する調査研究委員" },
    { year: "2021 –", text: "日本放射線技術学会 医療情報部会委員" },
    { year: "2020 – 2023", text: "国立社会保障・人口問題研究所 「一億総活躍社会」実現に向けた総合的研究プロジェクト委員" },
    { year: "2019 – 2023", text: "北海道大学 文部科学省課題解決型高度医療人材養成プログラム「病院経営アドミニストレータ育成拠点」運営委員" },
  ];

  const societies = [
    "日本医療情報学会",
    "日本公衆衛生学会",
    "日本疫学会",
    "日本臨床疫学会",
    "医療経済学会",
    "日本医療・病院管理学会",
    "日本放射線技術学会",
    "日本メディカルAI学会",
  ];

  const education = [
    { year: "2023", text: "東京大学 大学院医学系研究科 公共健康医学専攻　公衆衛生学修士（MPH）" },
    { year: "2020", text: "北海道大学 大学院保健科学研究院 博士後期課程　博士（保健科学）" },
    { year: "2014", text: "小樽商科大学 大学院商学研究科　経営管理修士（MBA）" },
    { year: "2013", text: "北海道大学 大学院保健科学院 修士課程　保健科学修士" },
    { year: "2011", text: "北海道大学 医学部保健学科　学士,診療放射線技師取得（保健科学）" },
  ];

  const papers = [
    {
      title:
        "Understanding Collaborative CT and MRI Utilization Through Network Analysis",
      journal: "JMIR Formative Research",
      year: "2026",
      url: "https://formative.jmir.org/2026/1/e72248",
      doi: "10.2196/72248",
    },
    {
      title:
        "Impact of the COVID-19 Pandemic on Continuity of Medical Treatment for Patients with Chronic Diseases in Japan",
      journal: "BMC Health Services Research",
      year: "2025",
      url: "https://link.springer.com/article/10.1186/s12913-025-12798-3",
      doi: "10.1186/s12913-025-12798-3",
    },
    {
      title:
        "Changes in Demand Volume and Patient / Health Care Provider Characteristics of First-Time Telehealth Users",
      journal: "Telemedicine and e-Health",
      year: "2024",
      url: "https://www.liebertpub.com/doi/10.1089/tmj.2023.0118",
      doi: "10.1089/tmj.2023.0118",
    },
    {
      title:
        "The Association Between Telehealth Utilization and Policy Responses on COVID-19 in Japan: Interrupted Time-Series Analysis",
      journal: "Interactive Journal of Medical Research",
      year: "2022",
      url: "https://www.i-jmr.org/2022/2/e39181",
      doi: "10.2196/39181",
    },
  ];

  // カードの著者名は論文一覧（publications.js）から DOI で引く
  const authorsOf = (doi) => allPapers.find((x) => x.doi === doi)?.authors ?? [];

  const projects = [
    { period: "2026.07 – 2027.03", title: "電子カルテ・レセプト統合解析による救急受診適正化モデルの構築", funder: "北海道科学技術総合振興センター（ノーステック財団） タレント補助金" },
    { period: "2026.06 – 2027.01", title: "保健医療リアルワールドデータを用いた患者受診行動予測に基づく医療政策評価のための高度モデル分析", funder: "文部科学省 AI for Science 萌芽的挑戦研究創出事業（SPReAD）" },
    { period: "2026.06 – 2027.03", title: "北海道における放射線治療の均てん化と集中化に向けた需給分析枠組みの開発", funder: "秋山記念生命科学振興財団" },
    { period: "2026.06 – 2026.12", title: "救急受診適正化のための機械学習による重症予測モデルの構築と要因分析", funder: "伊藤医薬学術交流財団 海外留学学会等研究交流助成" },
    { period: "2025.04 – 2026.03", title: "レセプトデータおよび電子カルテデータを活用した救急搬送適正評価モデルの構築", funder: "受託研究" },
    { period: "2024.04 – 2027.03", title: "高次の医療需給を評価し医療連携政策を支援する大規模レセプトデータ分析技術の開発", funder: "日本学術振興会 科学研究費助成事業 基盤研究(C)" },
    { period: "2024.04 – 2025.03", title: "OECDのSHA手法に適用可能な保健医療支出推計の速報化とCOVID-19関連費用算出に関する研究", funder: "厚生労働省 政策科学総合研究事業" },
    { period: "2023", title: "リアルワールドデータを用いた「リフィル処方箋」に関する政策対応前後の比較研究", funder: "受託研究" },
    { period: "2022.11 – 2023.12", title: "大規模レセプト・健診データベースを用いた With/Post COVID-19 における慢性疾患患者の治療継続性に関する研究", funder: "医療科学研究所 指定課題研究" },
    { period: "2021.04 – 2023.03", title: "地域の資源配置計画に資するNDBと医療・介護連結データを用いた需給評価手法の開発", funder: "日本学術振興会 科学研究費助成事業 若手研究" },
    { period: "2020.12 – 2021.11", title: "行政ビッグデータ分析基盤を用いた画像診断機器利用状況の可視化及び評価に関する研究", funder: "ファイザーヘルスリサーチ振興財団" },
    { period: "2018.04 – 2022.03", title: "地域医療における需給評価手法の開発：NDBを活用した将来予測モデル構築", funder: "日本学術振興会 科学研究費助成事業 若手研究" },
    { period: "2018.04", title: "ナショナルデータベース（NDB）データ分析における病名決定ロジック作成のための研究", funder: "厚生労働省 厚生労働科学研究費補助金" },
    { period: "2017.04 – 2019.03", title: "既存の公的統計を利用した厚生労働統計分野における国際統計報告の可能性の探索に関する研究", funder: "厚生労働省 厚生労働科学研究費補助金" },
  ];

  const courses = [
    {
      field: "データサイエンス",
      items: [
        { name: "医療情報学", slug: "medical-informatics" },
        { name: "データ解析入門Ⅰ・Ⅱ", slug: "data-analysis" },
        { name: "基礎医学特論", slug: "basic-medicine" },
      ],
    },
    {
      field: "公衆衛生・疫学",
      items: [
        { name: "衛生・公衆衛生学", slug: "public-health" },
        { name: "臨床疫学", slug: "clinical-epidemiology" },
        { name: "保健統計", slug: "health-statistics" },
        { name: "医療政策学", slug: "health-policy" },
      ],
    },
    {
      field: "医療経営",
      items: [
        { name: "医療マネジメント特講", slug: "healthcare-management" },
        { name: "地域ヘルスケアマネジメント", slug: "regional-healthcare" },
        { name: "病院経営ケーススタディ", slug: "hospital-management" },
      ],
    },
    {
      field: "経済",
      items: [
        { name: "医療経済学", slug: "health-economics" },
        { name: "医療産業論", slug: "health-industry" },
        { name: "医療と経済・社会", slug: "economy-society" },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* ── ヘッダー ── */}
      <header className="fixed top-0 inset-x-0 z-40 bg-white/85 backdrop-blur-sm border-b border-black/5">
        <div className="max-w-5xl mx-auto px-4 md:px-8 py-3 md:py-0 md:h-16 flex flex-col md:flex-row items-center justify-between gap-2">
          <a href="#top" className="text-sm tracking-wide font-bold">
            石川 智基
            <span className="text-[#7f8ea0] font-bold ml-2 text-xs tracking-[0.2em]">TOMOKI ISHIKAWA</span>
          </a>
          <nav className="flex flex-wrap justify-center md:justify-end gap-x-3 md:gap-x-6 gap-y-1 text-[11px] md:text-xs tracking-[0.06em] md:tracking-[0.16em] font-bold">
            <a href="#about" className="hover:text-[#0f766e]">ABOUT</a>
            <a href="#research" className="hover:text-[#0f766e]">RESEARCH</a>
            <a href="#projects" className="hover:text-[#0f766e]">PROJECTS</a>
            <a href="#teaching" className="hover:text-[#0f766e]">TEACHING</a>
            <a href="#contact" className="hover:text-[#0f766e]">CONTACT</a>
          </nav>
        </div>
      </header>

      {/* ── ヒーロー ── */}
      <section id="top" className={`relative min-h-screen flex flex-col justify-center px-6 overflow-hidden ${left ? "items-start text-left md:px-20 lg:px-32" : "items-center text-center"}`}>
        <div className="absolute inset-0 bg-white" />
        {mode && mode !== "d" && <HeroCanvas mode={mode} />}
        {left && <HeroSlides images={HERO_IMAGES} />}
        {/* デザイン切替（控えめ） */}
        <div className="absolute top-[88px] md:top-20 right-3 md:right-5 z-20 flex items-center gap-0.5 text-[10px] font-medium text-[#7f8ea0] opacity-50 hover:opacity-100 focus-within:opacity-100 transition-opacity" role="group" aria-label="背景デザインの切り替え">
          {(HERO_IMAGES.length ? ["a", "b", "c", "d"] : ["a", "b", "c"]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              aria-label={`背景デザイン ${m.toUpperCase()}`}
              aria-pressed={mode === m}
              className={`w-5 h-5 rounded-full leading-none transition-colors hover:text-[#0f766e] ${mode === m ? "bg-[#0f766e]/15 text-[#0f766e]" : ""}`}
            >
              {m.toUpperCase()}
            </button>
          ))}
        </div>
        {left ? (
          /* タイプD：英語のみ・セリフ体・白文字 */
          <div className="relative text-white" style={{ fontFamily: '"Cormorant Garamond", "Times New Roman", serif', textShadow: "0 1px 14px rgba(0,0,0,.45)" }}>
            <Reveal>
              <p className="text-[11px] md:text-[13px] tracking-[0.12em] md:tracking-[0.4em] font-semibold text-white/85 mb-6">
                DATA SCIENCE ・ MEDICAL INFORMATICS ・ HEALTH POLICY
              </p>
            </Reveal>
            <Reveal delay={100}>
              <p className="text-5xl md:text-7xl font-medium tracking-wide">Kyoto University</p>
              <p className="mt-3 mb-8 text-[19px] md:text-[24px] font-bold leading-snug">
                Center for Innovative Research and Education in Data Science<br />
                <span className="font-semibold text-white/90">Institute for Liberal Arts and Sciences</span>
              </p>
            </Reveal>
            <Reveal delay={150}>
              <h1 className="text-5xl md:text-7xl font-medium tracking-wide">Tomoki Ishikawa</h1>
            </Reveal>
            <Reveal delay={300}>
              <p className="mt-8 text-[12px] md:text-[13px] tracking-[0.4em] font-semibold text-white/85">VISION</p>
              <p className="mt-2 text-[19px] md:text-[23px] italic font-medium leading-relaxed text-white/95">
                Toward health, society, and education.<br className="md:hidden" /> Practicing science to go beyond data.
              </p>
            </Reveal>
            <Reveal delay={450}>
              <a href="#about" className="inline-block mt-12 text-sm tracking-[0.25em] font-semibold border-b border-white/60 pb-1 hover:border-white transition">
                LEARN MORE ↓
              </a>
              <div className="mt-8 flex flex-wrap justify-start gap-x-8 gap-y-3 text-[17px] font-semibold">
                <a href="https://researchmap.jp/ish0321" target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">researchmap ↗</a>
                <a href="https://ds.k.kyoto-u.ac.jp/" target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">CIREDS, Kyoto University ↗</a>
                <a href="https://orcid.org/0000-0001-8725-6508" target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">ORCID ↗</a>
              <a href="https://scholar.google.com/citations?user=Spoi8SEAAAAJ&hl=ja" target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">Google Scholar ↗</a>
              </div>
            </Reveal>
          </div>
        ) : (
        <div className="relative">
          <Reveal>
            <p className={`text-[10px] md:text-[11px] tracking-[0.12em] md:tracking-[0.4em] ${left ? "text-[#2b3742]" : "text-[#7f8ea0]"} mb-6`}>
              DATA SCIENCE ・ MEDICAL INFORMATICS ・ HEALTH POLICY
            </p>
          </Reveal>
          {/* 1列。英語（セリフ体）を主にし、その下に日本語（明朝体）を小さく添える */}
          <Reveal delay={100}>
            <div className="max-w-3xl mx-auto" style={{ fontFamily: '"Cormorant Garamond", "Times New Roman", serif' }}>
              <p className="text-lg md:text-xl font-semibold tracking-[0.2em] text-[#1f3a5f] uppercase">Kyoto University</p>
              <p className="mt-1 text-[13px] md:text-sm italic text-[#5b6975] leading-relaxed">
                Center for Innovative Research and Education in Data Science,<br className="md:hidden" /> Institute for Liberal Arts and Sciences
              </p>
              <p lang="ja" className="mt-1 text-[11px] md:text-xs tracking-wider text-[#5b6975] leading-relaxed" style={{ fontFamily: '"Noto Serif JP", "Hiragino Mincho ProN", serif' }}>
                京都大学 国際高等教育院附属 <br className="md:hidden" />データ科学イノベーション教育研究センター
              </p>
              <h1 className="mt-8 text-4xl md:text-[64px] md:leading-tight font-medium tracking-wide text-[#1f3a5f]">Tomoki Ishikawa</h1>
              <p lang="ja" className="mt-1 text-sm md:text-base tracking-[0.3em] text-[#1f3a5f]" style={{ fontFamily: '"Noto Serif JP", "Hiragino Mincho ProN", serif' }}>石川 智基</p>
              <p className="mt-8 text-xs md:text-[13px] font-semibold tracking-[0.4em] text-[#0f766e]">VISION</p>
              <p className="mt-2 text-sm md:text-lg italic text-[#5b6975] leading-relaxed">
                Toward health, society, and education.<br className="md:hidden" /> Practicing science to go beyond data.
              </p>
              <p lang="ja" className="mt-1 text-[11px] md:text-xs tracking-wider text-[#5b6975] leading-relaxed" style={{ fontFamily: '"Noto Serif JP", "Hiragino Mincho ProN", serif' }}>
                健康・社会・教育へ。データを超えるために、科学する
              </p>
            </div>
          </Reveal>
          <Reveal delay={450}>
            <a href="#about" className="inline-block mt-12 text-xs tracking-[0.25em] text-[#0f766e] border-b border-[#0f766e]/40 pb-1 hover:border-[#0f766e] transition">
              LEARN MORE ↓
            </a>
            <div className={`mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-[#0f766e] ${left ? "justify-start" : "justify-center"}`}>
              <a href="https://researchmap.jp/ish0321" target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">researchmap ↗</a>
              <a href="https://ds.k.kyoto-u.ac.jp/" target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">京都大学 CIREDS ↗</a>
              <a href="https://orcid.org/0000-0001-8725-6508" target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">ORCID ↗</a>
              <a href="https://scholar.google.com/citations?user=Spoi8SEAAAAJ&hl=ja" target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">Google Scholar ↗</a>
            </div>
          </Reveal>
        </div>
        )}
      </section>

      {/* ── ABOUT ── */}
      <section id="about" className="px-6 py-16 md:py-20 bg-white">
        <div className="max-w-3xl mx-auto text-center">
          <Reveal>
            <p className="text-[11px] tracking-[0.35em] text-[#7f8ea0] mb-6">ABOUT</p>
          </Reveal>
          <Reveal delay={100}>
            <p className="text-lg md:text-xl leading-loose text-[#2b3742] font-light">
              医療情報学を軸に、特定の分野にとどまらず、データにもとづいて医療や社会の課題に向き合っています。分析から得られた知見を、政策や現場の議論に少しでも役立てられるよう、領域を横断した研究と教育に取り組んでいます。
            </p>
          </Reveal>
          <Reveal delay={250}>
            <p className="mt-10 mb-5 text-[11px] tracking-[0.35em] text-[#7f8ea0]">FIELDS</p>
            <div className="flex flex-wrap justify-center gap-3">
              {interests.map((k) => (
                <span key={k} className="text-xs tracking-wide border border-[#0f766e]/20 rounded-full px-4 py-1.5 text-[#5b6975]">
                  {k}
                </span>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── プロフィール（3列 / レスポンシブで1列） ── */}
      <section className="relative px-6 py-14 md:py-[72px] bg-[#f2f4f7] border-y border-black/5 overflow-hidden">
        <div className="relative max-w-5xl mx-auto">
          <Reveal>
            <p className="text-[11px] tracking-[0.35em] text-[#7f8ea0] mb-8 text-center">PROFILE</p>
          </Reveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
            {profile.map((p, i) => (
              <Reveal key={p.en} delay={i * 120}>
                <div className="text-center md:text-left">
                  <p className="text-[10px] tracking-[0.3em] text-[#93a0af] mb-3">{p.en}</p>
                  <h3 className="text-lg md:text-xl font-medium mb-4 text-[#1f3a5f]">{p.title}</h3>
                  <p className="text-sm text-[#5b6975] leading-loose">{p.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── 経歴 ── */}
      <section className="relative px-6 py-16 md:py-20 bg-white overflow-hidden">
        <div className="relative max-w-4xl mx-auto">
          <Reveal>
            <p className="text-[11px] tracking-[0.35em] text-[#7f8ea0] mb-8 text-center">CAREER</p>
          </Reveal>

          {/* 現職：1列 */}
          <div className="mb-10 md:mb-12">
            <Reveal>
              <h3 className="text-base font-medium text-[#1f3a5f] mb-6 pb-3 border-b border-[#0f766e]/25">現職</h3>
            </Reveal>
            <Reveal>
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] tracking-[0.15em] text-white bg-[#0f766e] rounded px-2 py-0.5">本務</span>
                  <span className="text-xs text-[#7f8ea0] tabular-nums">2026.02 –</span>
                </div>
                <p className="text-[#1f3a5f] font-medium leading-relaxed">京都大学 国際高等教育院附属 データ科学イノベーション教育研究センター 特定准教授</p>
              </div>
            </Reveal>
            <Reveal delay={80}>
              <p className="text-[11px] tracking-[0.2em] text-[#93a0af] mb-3">兼務</p>
            </Reveal>
            <div className="space-y-3">
              {concurrent.map((text, i) => (
                <Reveal key={text} delay={100 + i * 60}>
                  <p className="text-sm text-[#5b6975] leading-relaxed">{text}</p>
                </Reveal>
              ))}
            </div>
          </div>

          {/* それ以外：2列 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-14 md:gap-16">
            {/* 左：職歴＋委員歴 */}
            <div className="space-y-12">
              <div>
                <Reveal>
                  <h3 className="text-base font-medium text-[#1f3a5f] mb-6 pb-3 border-b border-[#0f766e]/25">職歴</h3>
                </Reveal>
                <div className="space-y-5">
                  {pastPositions.map((p, i) => (
                    <Reveal key={p.text} delay={i * 70}>
                      <div className="flex gap-4 text-sm">
                        <span className="text-[#7f8ea0] shrink-0 w-24 tabular-nums">{p.year}</span>
                        <span className="text-[#2b3742] leading-relaxed">{p.text}</span>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>

              <div>
                <Reveal>
                  <h3 className="text-base font-medium text-[#1f3a5f] mb-6 pb-3 border-b border-[#0f766e]/25">委員歴</h3>
                </Reveal>
                <div className="space-y-5">
                  {committees.map((c, i) => (
                    <Reveal key={c.text} delay={i * 70}>
                      <div className="flex gap-4 text-sm">
                        <span className="text-[#7f8ea0] shrink-0 w-24 tabular-nums">{c.year}</span>
                        <span className="text-[#2b3742] leading-relaxed">{c.text}</span>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            </div>

            {/* 右：学歴＋参加学会 */}
            <div className="space-y-12">
              <div>
                <Reveal>
                  <h3 className="text-base font-medium text-[#1f3a5f] mb-6 pb-3 border-b border-[#0f766e]/25">学歴</h3>
                </Reveal>
                <div className="space-y-5">
                  {education.map((e, i) => (
                    <Reveal key={e.text} delay={i * 70}>
                      <div className="flex gap-4 text-sm">
                        <span className="text-[#7f8ea0] shrink-0 w-10 tabular-nums leading-relaxed">{e.year}</span>
                        <span className="text-[#2b3742] leading-relaxed">{e.text}</span>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>

              <div>
                <Reveal>
                  <h3 className="text-base font-medium text-[#1f3a5f] mb-6 pb-3 border-b border-[#0f766e]/25">参加学会</h3>
                </Reveal>
                <div className="space-y-3">
                  {societies.map((name, i) => (
                    <Reveal key={name} delay={i * 50}>
                      <p className="text-sm text-[#2b3742] leading-relaxed">{name}</p>
                    </Reveal>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── RESEARCH（英語論文カード） ── */}
      <section id="research" className="relative px-6 py-16 md:py-20 bg-[#f2f4f7] border-y border-black/5 overflow-hidden">
        <div className="relative max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <Reveal><p className="text-[11px] tracking-[0.35em] text-[#7f8ea0] mb-4">RESEARCH</p></Reveal>
            <Reveal delay={100}><h2 className="text-2xl md:text-3xl font-light text-[#1f3a5f]">論文</h2></Reveal>
            <Reveal delay={180}>
              <p className="mt-5 text-sm text-[#5b6975] leading-relaxed">
                査読付きの英語論文の一部を紹介します。すべての論文は下の一覧からご覧いただけます。
              </p>
            </Reveal>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            {papers.map((p, i) => (
              <Reveal key={p.url} delay={i * 80}>
                <a
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex flex-col h-full bg-white border border-black/10 rounded-lg p-4 hover:border-[#0f766e]/50 hover:shadow-sm transition"
                >
                  <p className="text-[10px] tracking-[0.15em] text-[#93a0af] mb-2">
                    {p.journal} ・ {p.year}
                  </p>
                  <h3 className="text-[13px] leading-relaxed text-[#2b3742] group-hover:text-[#0f766e] transition">
                    {p.title}
                  </h3>
                  <Authors names={authorsOf(p.doi)} className="mt-2 text-[11px] leading-relaxed text-[#7f8ea0]" />
                  <span className="mt-auto pt-3 text-[10px] tracking-[0.2em] text-[#0f766e]">
                    VIEW ARTICLE →
                  </span>
                </a>
              </Reveal>
            ))}
          </div>

          <Reveal delay={160}>
            <div className="mt-10">
              <Fold label={`論文一覧（全${allPapers.length}件）`}>
                <Pager
                  items={allPapers}
                  render={(p) => (
                    <li key={p.url} className="flex flex-col md:flex-row md:gap-6 py-3 px-1 border-b border-black/5 last:border-b-0">
                      <span className="text-xs text-[#7f8ea0] md:w-10 shrink-0 tabular-nums md:pt-0.5">{p.year}</span>
                      <div className="min-w-0">
                        <a href={p.url} target="_blank" rel="noreferrer" className="text-[13px] leading-relaxed text-[#2b3742] hover:text-[#0f766e] break-words transition">
                          {p.title}
                        </a>
                        <Authors names={p.authors} className="text-[11px] leading-relaxed text-[#7f8ea0] mt-1" />
                        <p className="text-[11px] text-[#93a0af] mt-0.5">
                          {p.journal}
                          {p.note ? `（${p.note}）` : ""}
                        </p>
                      </div>
                    </li>
                  )}
                />
              </Fold>
            </div>
          </Reveal>

          <Reveal delay={200}>
            <div className="text-center mt-12">
              <a
                href="https://researchmap.jp/ish0321/published_papers"
                target="_blank"
                rel="noreferrer"
                className="text-xs tracking-[0.25em] text-[#5b6975] border-b border-black/20 pb-1 hover:text-[#0f766e] hover:border-[#0f766e] transition"
              >
                VIEW ALL PUBLICATIONS →
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── 研究プロジェクト（研究費・助成金） ── */}
      <section id="projects" className="px-6 py-16 md:py-20 bg-white border-t border-black/5">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <Reveal><p className="text-[11px] tracking-[0.35em] text-[#7f8ea0] mb-4">FUNDING</p></Reveal>
            <Reveal delay={100}><h2 className="text-2xl md:text-3xl font-light text-[#1f3a5f]">研究プロジェクト</h2></Reveal>
            <Reveal delay={180}>
              <p className="mt-5 text-sm text-[#5b6975] leading-relaxed">
                これまでに携わった主な共同研究プロジェクト・競争的研究費／助成金です。
              </p>
            </Reveal>
          </div>

          <Reveal delay={160}>
            <Fold open label={`研究プロジェクト一覧（全${projects.length}件）`}>
              <Pager
                items={projects}
                render={(p) => (
                  <li key={p.title} className="flex flex-col md:flex-row md:gap-6 py-4 px-1 border-b border-black/5 last:border-b-0">
                    <span className="text-xs text-[#7f8ea0] md:w-36 shrink-0 tabular-nums mb-1 md:mb-0 md:pt-0.5">
                      {p.period}
                    </span>
                    <div>
                      <h3 className="text-sm text-[#2b3742] leading-relaxed">{p.title}</h3>
                      <p className="text-xs text-[#93a0af] mt-1">{p.funder}</p>
                    </div>
                  </li>
                )}
              />
            </Fold>
          </Reveal>

          <Reveal delay={120}>
            <div className="text-center mt-12">
              <a
                href="https://researchmap.jp/ish0321/research_projects"
                target="_blank"
                rel="noreferrer"
                className="text-xs tracking-[0.25em] text-[#5b6975] border-b border-black/20 pb-1 hover:text-[#0f766e] hover:border-[#0f766e] transition"
              >
                VIEW ALL PROJECTS →
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── TEACHING ── */}
      <section id="teaching" className="px-6 py-16 md:py-20 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <Reveal><p className="text-[11px] tracking-[0.35em] text-[#7f8ea0] mb-4">TEACHING</p></Reveal>
            <Reveal delay={100}><h2 className="text-2xl md:text-3xl font-light text-[#1f3a5f]">教育</h2></Reveal>
            <Reveal delay={180}>
              <p className="mt-5 text-sm text-[#5b6975] leading-relaxed">
                担当する科目を分野ごとにまとめています。科目名から資料のページへ移動できます。（準備中）
              </p>
            </Reveal>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {courses.map((c, i) => (
              <Reveal key={c.field} delay={i * 80}>
                <div className="bg-[#f2f4f7] border border-black/10 rounded-lg p-7 h-full">
                  <p className="text-[11px] tracking-[0.2em] text-[#93a0af] mb-5">{c.field}</p>
                  <div className="flex flex-wrap gap-2">
                    {c.items.map((it) => (
                      <Link
                        key={it.slug}
                        href={`/teaching/${it.slug}`}
                        className="text-sm border border-black/10 rounded-full px-3.5 py-1 text-[#5b6975] hover:bg-[#0f766e] hover:text-white hover:border-[#0f766e] transition"
                      >
                        {it.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── CONTACT ── */}
      <section id="contact" className="px-6 py-16 md:py-20 bg-[#f2f4f7] border-t border-black/5">
        <div className="max-w-3xl mx-auto text-center">
          <Reveal><p className="text-[11px] tracking-[0.35em] text-[#7f8ea0] mb-4">CONTACT</p></Reveal>
          <Reveal delay={100}>
            <p className="text-lg md:text-xl font-light leading-loose text-[#2b3742]">
              研究・教育に関するお問い合わせは、<br className="md:hidden" />下記のプロフィールからお願いいたします。
            </p>
          </Reveal>
          <Reveal delay={200}>
            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <a href="https://researchmap.jp/ish0321" target="_blank" rel="noreferrer"
                 className="border border-[#0f766e]/30 rounded-full px-7 py-3 text-xs tracking-[0.2em] text-[#5b6975] hover:bg-[#0f766e] hover:text-white hover:border-[#0f766e] transition">
                researchmap
              </a>
              <a href="https://orcid.org/0000-0001-8725-6508" target="_blank" rel="noreferrer"
                 className="border border-[#0f766e]/30 rounded-full px-7 py-3 text-xs tracking-[0.2em] text-[#5b6975] hover:bg-[#0f766e] hover:text-white hover:border-[#0f766e] transition">
                ORCID
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── フッター ── */}
      <footer className="px-6 py-10 bg-[#1f3a5f] text-[#93a0af]">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between gap-6 text-xs leading-relaxed">
          <div>
            <p className="text-white tracking-wide">石川 智基 ・ Tomoki Ishikawa</p>
            <p className="mt-2">京都大学 国際高等教育院附属 データ科学イノベーション教育研究センター 特定准教授</p>
            <p>
              京都市左京区吉田近衛町69
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("京都市左京区吉田近衛町69")}`}
                target="_blank"
                rel="noreferrer"
                className="ml-3 text-white/80 border-b border-white/30 hover:text-white hover:border-white transition"
              >
                Google Map ↗
              </a>
            </p>
          </div>
          <span className="md:self-end">© Tomoki Ishikawa</span>
        </div>
      </footer>
    </div>
  );
}
