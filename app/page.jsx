"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { allPapers, isMe } from "./publications";
import { HERO_IMAGES } from "./heroImages";
import HeroCanvas from "./HeroCanvas";
import SectionBg from "./SectionBg";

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

function Timeline({ items }) {
  return (
    <ol className="relative border-l border-[#0f766e]/25 ml-[5px]">
      {items.map((it, i) => (
        <Reveal key={it.text} delay={i * 50}>
          <li className="relative pl-6 py-2 flex gap-4 text-sm">
            <span className="absolute -left-[5px] top-[15px] w-[9px] h-[9px] rounded-full bg-white border-2 border-[#0f766e]" />
            <span className="text-[#7f8ea0] shrink-0 w-10 tabular-nums leading-relaxed">{it.year}</span>
            <span className="text-[#2b3742] leading-relaxed">{it.text}</span>
          </li>
        </Reveal>
      ))}
    </ol>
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

  const concurrent = [
    "旭川医科大学 社会医学講座 客員准教授",
    "自治医科大学 データサイエンスセンター 客員研究員",
    "北海道大学 大学院保健科学研究院 客員准教授",
    "東京大学 大学院医学系研究科 客員研究員",
  ];

  const pastPositions = [
    { year: "2026", text: "旭川医科大学 社会医学講座 講師" },
    { year: "2025", text: "OECD 雇用労働社会問題局（DELSA）（短期職員）" },
    { year: "2018", text: "医療経済研究機構 研究員、主任研究員を経て主席研究員" },
    { year: "2017", text: "北海道大学 大学院保健科学研究院 助教／特任助教" },
  ];

  const committees = [
    { year: "2026", text: "北海道公衆衛生学会 評議員、編集委員" },
    { year: "2026", text: "国立社会保障・人口問題研究所 社会保障費の総合的な把握と統計の向上に資する調査研究委員" },
    { year: "2021", text: "日本放射線技術学会 医療情報部会委員" },
    { year: "2020", text: "国立社会保障・人口問題研究所 「一億総活躍社会」実現に向けた総合的研究プロジェクト委員" },
    { year: "2019", text: "北海道大学 文部科学省課題解決型高度医療人材養成プログラム「病院経営アドミニストレータ育成拠点」運営委員" },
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
            <span className="hidden lg:inline text-[#7f8ea0] font-bold ml-2 text-xs tracking-[0.2em]">TOMOKI ISHIKAWA</span>
          </a>
          <nav className="flex flex-wrap justify-center md:justify-end gap-x-3 md:gap-x-4 lg:gap-x-7 gap-y-1 text-[11px] md:text-[11px] lg:text-xs tracking-[0.06em] md:tracking-[0.08em] lg:tracking-[0.16em] font-bold">
            <a href="#about" className="group flex flex-col items-center leading-tight hover:text-[#0f766e] transition">
              <span>ABOUT</span>
              <span className="mt-1 text-[9px] md:text-[10px] font-medium tracking-[0.08em] text-[#7f8ea0] group-hover:text-[#0f766e]">概要</span>
            </a>
            <a href="#research" className="group flex flex-col items-center leading-tight hover:text-[#0f766e] transition">
              <span>RESEARCH</span>
              <span className="mt-1 text-[9px] md:text-[10px] font-medium tracking-[0.08em] text-[#7f8ea0] group-hover:text-[#0f766e]">論文</span>
            </a>
            <a href="#projects" className="group flex flex-col items-center leading-tight hover:text-[#0f766e] transition">
              <span>PROJECTS</span>
              <span className="mt-1 text-[9px] md:text-[10px] font-medium tracking-[0.08em] text-[#7f8ea0] group-hover:text-[#0f766e]">研究プロジェクト</span>
            </a>
            <a href="#teaching" className="group flex flex-col items-center leading-tight hover:text-[#0f766e] transition">
              <span>TEACHING</span>
              <span className="mt-1 text-[9px] md:text-[10px] font-medium tracking-[0.08em] text-[#7f8ea0] group-hover:text-[#0f766e]">教育</span>
            </a>
            <a href="/research-instruction" className="group flex flex-col items-center leading-tight hover:text-[#0f766e] transition">
              <span>RESEARCH INSTRUCTION</span>
              <span className="mt-1 text-[9px] md:text-[10px] font-medium tracking-[0.08em] text-[#7f8ea0] group-hover:text-[#0f766e]">研究指導</span>
            </a>
            <a href="#contact" className="group flex flex-col items-center leading-tight hover:text-[#0f766e] transition">
              <span>CONTACT</span>
              <span className="mt-1 text-[9px] md:text-[10px] font-medium tracking-[0.08em] text-[#7f8ea0] group-hover:text-[#0f766e]">お問い合わせ</span>
            </a>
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
                Toward health, society, and education<br className="md:hidden" /> beyond data.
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
              <a href="/research-instruction" target="_blank" rel="noreferrer" className="inline-block mt-6 text-[15px] border border-white/50 rounded-full px-5 py-2 hover:bg-white hover:text-[#1f3a5f] transition">
                Information for prospective graduate students and research fellows ↗
              </a>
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
                Toward health, society, and education<br className="md:hidden" /> beyond data.
              </p>
              <p lang="ja" className="mt-1 text-[11px] md:text-xs tracking-wider text-[#5b6975] leading-relaxed" style={{ fontFamily: '"Noto Serif JP", "Hiragino Mincho ProN", serif' }}>
                データを超えた健康・社会・教育へ向けて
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
            <a href="/research-instruction" target="_blank" rel="noreferrer" className="inline-block mt-7 text-xs tracking-[0.12em] text-[#0f766e] border border-[#0f766e]/30 rounded-full px-5 py-2 hover:bg-[#0f766e] hover:text-white hover:border-[#0f766e] transition">
              大学院生・研究院生の受入れについて ↗
            </a>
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
            <div className="max-w-2xl mx-auto space-y-5 text-left text-sm md:text-[15px] leading-[2.1] text-[#2b3742]">
              <p>医療情報学を軸に、領域を横断した研究と教育に取り組んでいます。日常にあふれるリアルワールドデータを高度に利用する分析技術を開発しながら、生活を支える政策や現場の議論に貢献する成果を創出すべく研究に取り組んでいます。</p>
              <p>教育では、実際のデータに触れながら、結果の解釈と結論にたどり着くまでのプロセスを一緒に伴走します。本質的に解きたい問いの定式化を通じて、解にたどり着くまでの道を共に歩めるよう考えて臨んでいます。</p>
            </div>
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

      {/* ── 経歴 ── */}
      <section className="relative px-6 py-16 md:py-20 bg-white overflow-hidden">
        <div className="relative max-w-4xl mx-auto">
          <Reveal>
            <p className="text-[11px] tracking-[0.35em] text-[#7f8ea0] mb-4 text-center">CAREER</p>
          </Reveal>
          <Reveal delay={100}>
            <h2 className="text-2xl md:text-3xl font-light text-[#1f3a5f] text-center mb-10">経歴</h2>
          </Reveal>

          {/* 現職 */}
          <div className="mb-8">
            <Reveal>
              <h3 className="text-base font-medium text-[#1f3a5f] mb-4 pb-2 border-b border-[#0f766e]/25">現職</h3>
            </Reveal>
            <Reveal>
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] tracking-[0.15em] text-white bg-[#0f766e] rounded px-2 py-0.5">本務</span>
                  <span className="text-xs text-[#7f8ea0] tabular-nums">2026.02 –</span>
                </div>
                <p className="text-[#1f3a5f] font-medium leading-relaxed">京都大学 国際高等教育院附属 データ科学イノベーション教育研究センター 特定准教授</p>
              </div>
            </Reveal>
            <Reveal delay={80}>
              <p className="text-[11px] tracking-[0.2em] text-[#93a0af] mb-2">兼務</p>
            </Reveal>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1.5">
              {concurrent.map((text, i) => (
                <Reveal key={text} delay={100 + i * 50}>
                  <p className="text-sm text-[#5b6975] leading-relaxed">{text}</p>
                </Reveal>
              ))}
            </div>
          </div>

          {/* 職歴・学歴・委員歴：タイムライン（1列） */}
          <div className="mb-8">
            <Reveal><h3 className="text-base font-medium text-[#1f3a5f] mb-4 pb-2 border-b border-[#0f766e]/25">学歴</h3></Reveal>
            <Timeline items={education} />
          </div>

          <Fold label="Other">
          <div className="space-y-8 px-1 py-6">
            <div>
              <Reveal><h3 className="text-base font-medium text-[#1f3a5f] mb-4 pb-2 border-b border-[#0f766e]/25">職歴</h3></Reveal>
              <Timeline items={pastPositions} />
            </div>
            <div>
              <Reveal><h3 className="text-base font-medium text-[#1f3a5f] mb-4 pb-2 border-b border-[#0f766e]/25">委員歴</h3></Reveal>
              <Timeline items={committees} />
            </div>
            <div>
              <Reveal><h3 className="text-base font-medium text-[#1f3a5f] mb-4 pb-2 border-b border-[#0f766e]/25">参加学会</h3></Reveal>
              <Reveal>
                <p className="text-sm text-[#2b3742] leading-relaxed">{societies.join("、")}</p>
              </Reveal>
            </div>
          </div>
          </Fold>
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
      <section id="projects" className="relative isolate overflow-hidden px-6 py-16 md:py-20 bg-white border-t border-black/5">
        <SectionBg kinds={["t1", "t2", "t3"]} initial="t2" />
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
      <section id="teaching" className="relative isolate overflow-hidden px-6 py-16 md:py-20 bg-white border-t border-black/5">
        <SectionBg kinds={["p1", "p2", "p3"]} initial="p3" />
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

          <div className="max-w-3xl mx-auto border-t border-black/10">
            {courses.map((c, i) => (
              <Reveal key={c.field} delay={i * 80}>
                <div className="grid md:grid-cols-[11rem_1fr] gap-x-8 gap-y-2 py-5 border-b border-black/10">
                  <p className="text-[11px] tracking-[0.2em] text-[#93a0af] pt-1">{c.field}</p>
                  <ul className="space-y-2">
                    {c.items.map((it) => (
                      <li key={it.slug}>
                        <Link
                          href={`/teaching/${it.slug}`}
                          className="text-sm text-[#2b3742] hover:text-[#0f766e] hover:underline underline-offset-4 transition"
                        >
                          {it.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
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
