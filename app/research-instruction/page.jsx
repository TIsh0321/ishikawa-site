import Link from "next/link";
import HeroCanvas from "../HeroCanvas";

export const metadata = {
  title: "研究指導 | 石川 智基",
  robots: { index: false, follow: false },
};

export default function SupervisionPage() {
  return (
    <div className="relative isolate min-h-screen flex flex-col bg-white">
      {/* 背景：トップのパターンCと同じネットワーク（淡く） */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none opacity-[0.2]">
        <HeroCanvas mode="c" />
      </div>

      <main className="flex-1 w-full max-w-3xl mx-auto px-6 py-16 md:py-24">
        <Link href="/" className="text-xs tracking-[0.15em] text-[#0f766e] hover:underline">
          ← トップへ戻る
        </Link>

        <p className="mt-14 text-[11px] tracking-[0.2em] text-[#7f8ea0]">RESEARCH INSTRUCTION</p>
        <h1 className="mt-3 text-2xl md:text-4xl font-light text-[#1f3a5f] leading-snug">研究指導</h1>

        <h2 className="mt-14 text-base font-medium text-[#1f3a5f] pb-3 border-b border-[#0f766e]/25">
          大学院生・研究院生の受入れについて
        </h2>
        <div className="mt-6 space-y-5 text-sm md:text-base leading-loose text-[#5b6975]">
          <p>
            大学院生・研究院生の受入れについての案内を、こちらにまとめる予定です。現在、内容を準備しています。
          </p>
          <p>
            受入れに関心をお持ちの方は、研究内容や業績を
            <a href="https://researchmap.jp/ish0321" target="_blank" rel="noreferrer" className="text-[#0f766e] hover:underline underline-offset-4">
              researchmap
            </a>
            でご覧いただけます。
          </p>
        </div>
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
