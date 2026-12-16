import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { tokenFor, safeEqual, cookieName } from "../auth";
import { unlock } from "./actions";
import HeroCanvas from "../../HeroCanvas";

const material = [{ label: "講義スライド（準備中）", href: "#" }];

// 科目の追加・修正はここを編集する（キーはトップページの slug と揃える）
const COURSES = {
  "medical-informatics": {
    name: "医療情報学",
    field: "データサイエンス",
    summary: "医療で扱う情報の種類や仕組みと、その活用のしかたを学びます。データを丁寧に扱うための基礎を一緒に確認していきます。",
    materials: material,
  },
  "data-analysis": {
    name: "データ解析入門Ⅰ・Ⅱ",
    field: "データサイエンス",
    summary: "データの整理や可視化、基本的な統計手法を、手を動かしながら学びます。",
    materials: material,
  },
  "basic-medicine": {
    name: "基礎医学特論",
    field: "データサイエンス",
    summary: "基礎医学に関わる話題を取り上げ、データの読み解き方とあわせて考えます。",
    materials: material,
  },
  "public-health": {
    name: "衛生・公衆衛生学",
    field: "公衆衛生・疫学",
    summary: "人々の健康を支える制度や取り組みの基礎を学びます。身近な事例を手がかりに考えます。",
    materials: material,
  },
  "clinical-epidemiology": {
    name: "臨床疫学",
    field: "公衆衛生・疫学",
    summary: "研究デザインやバイアスの考え方を学び、臨床の問いにデータで向き合うための基礎を扱います。",
    materials: material,
  },
  "health-statistics": {
    name: "保健統計",
    field: "公衆衛生・疫学",
    summary: "保健に関する統計指標の読み方と、基本的な解析の考え方を学びます。",
    materials: material,
  },
  "health-policy": {
    name: "医療政策学",
    field: "公衆衛生・疫学",
    summary: "医療の制度と政策の基本を整理し、データを踏まえた議論のしかたを考えます。",
    materials: material,
  },
  "healthcare-management": {
    name: "医療マネジメント特講",
    field: "医療経営",
    summary: "医療を提供する組織の運営について、いくつかの視点から考えます。",
    materials: material,
  },
  "regional-healthcare": {
    name: "地域ヘルスケアマネジメント",
    field: "医療経営",
    summary: "地域の医療や介護の連携と、それを支える仕組みについて考えます。",
    materials: material,
  },
  "hospital-management": {
    name: "病院経営ケーススタディ",
    field: "医療経営",
    summary: "病院経営の事例をもとに、課題の整理と対応の考え方を話し合います。",
    materials: material,
  },
  "health-economics": {
    name: "医療経済学",
    field: "経済",
    summary: "経済学の基本的な考え方を使って、医療の需要と供給や費用の問題を学びます。",
    materials: material,
  },
  "health-industry": {
    name: "医療産業論",
    field: "経済",
    summary: "医療に関わる産業の構造と役割を概観します。",
    materials: material,
  },
  "economy-society": {
    name: "医療と経済・社会",
    field: "経済",
    summary: "医療と経済、社会とのつながりを、身近な話題から考えます。",
    materials: material,
  },
};

// 授業ごとにパスワードで保護する（ページの内容はサーバーで確認してから返す）
export const dynamic = "force-dynamic";

export function generateMetadata({ params }) {
  const course = COURSES[params.slug];
  return course ? { title: `${course.name} | 石川 智基`, robots: { index: false, follow: false } } : {};
}

export default function CoursePage({ params, searchParams }) {
  const course = COURSES[params.slug];
  if (!course) notFound();

  const expected = tokenFor(params.slug);
  const given = cookies().get(cookieName(params.slug))?.value;
  // パスワードを登録していない授業は、そのまま公開（保留中）。登録した授業だけ保護される
  const authed = !expected || Boolean(given && safeEqual(given, expected));

  if (!authed) {
    return (
      <div className="relative isolate min-h-screen flex flex-col bg-white">
        {/* 背景：トップのパターンCと同じネットワーク */}
        <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none opacity-[0.35]">
          <HeroCanvas mode="c" />
        </div>
        <main className="flex-1 w-full max-w-md mx-auto px-6 py-16 md:py-24">
          <Link href="/#teaching" className="text-xs tracking-[0.15em] text-[#0f766e] hover:underline">
            ← 講義一覧へ戻る
          </Link>
          <p className="mt-14 text-[11px] tracking-[0.2em] text-[#7f8ea0]">{course.field}</p>
          <h1 className="mt-3 text-2xl font-light text-[#1f3a5f] leading-snug">{course.name}</h1>
          <form action={unlock.bind(null, params.slug)} className="mt-10">
              <label htmlFor="password" className="block text-xs tracking-[0.15em] text-[#7f8ea0] mb-2">
                パスワード
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                className="w-full border border-black/15 rounded px-3 py-2 text-sm text-[#2b3742] focus:outline-none focus:border-[#0f766e]"
              />
              {searchParams?.e && <p className="mt-3 text-xs text-[#b4493f]">パスワードが違います。</p>}
              <button type="submit" className="mt-5 text-xs tracking-[0.2em] text-[#0f766e] border-b border-[#0f766e]/40 pb-1 hover:border-[#0f766e]">
                開く
              </button>
            </form>
        </main>
      </div>
    );
  }

  return (
    <div className="relative isolate min-h-screen flex flex-col bg-white">
        {/* 背景：トップのパターンCと同じネットワーク */}
        <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none opacity-[0.35]">
          <HeroCanvas mode="c" />
        </div>
      <main className="flex-1 w-full max-w-3xl mx-auto px-6 py-16 md:py-24">
        <Link href="/#teaching" className="text-xs tracking-[0.15em] text-[#0f766e] hover:underline">
          ← 講義一覧へ戻る
        </Link>

        <p className="mt-14 text-[11px] tracking-[0.2em] text-[#7f8ea0]">{course.field}</p>
        <h1 className="mt-3 text-2xl md:text-4xl font-light text-[#1f3a5f] leading-snug">{course.name}</h1>
        <p className="mt-8 text-sm md:text-base leading-loose text-[#5b6975]">{course.summary}</p>

        <h2 className="mt-16 text-base font-medium text-[#1f3a5f] pb-3 border-b border-[#0f766e]/25">資料</h2>
        <ul>
          {course.materials.map((m) => (
            <li key={m.label} className="py-4 border-b border-black/10">
              <a href={m.href} className="text-sm text-[#0f766e] hover:underline">
                {m.label}
              </a>
            </li>
          ))}
        </ul>
      </main>

      <footer className="px-6 py-10 bg-[#1f3a5f] text-[#93a0af]">
        <div className="max-w-3xl mx-auto flex flex-col md:flex-row justify-between gap-2 text-xs">
          <span className="text-white tracking-wide">石川 智基 ・ Tomoki Ishikawa</span>
          <span>© Tomoki Ishikawa</span>
        </div>
      </footer>
    </div>
  );
}
