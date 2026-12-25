import Link from "next/link";
import { cookies } from "next/headers";
import { safeEqual } from "../teaching/auth";
import { memberToken, MEMBER_COOKIE } from "./auth";
import { unlockMember } from "./actions";
import HeroCanvas from "../HeroCanvas";

export const metadata = {
  title: "Member | 石川 智基",
  robots: { index: false, follow: false },
};

// パスワードで保護する（ページの内容はサーバーで確認してから返す）
export const dynamic = "force-dynamic";

export default function MemberPage({ searchParams }) {
  const expected = memberToken();
  const given = cookies().get(MEMBER_COOKIE)?.value;
  // 授業ページと違い、パスワードが未設定の間は公開せず閉じておく
  const authed = Boolean(expected && given && safeEqual(given, expected));

  return (
    <div className="relative isolate min-h-screen flex flex-col bg-white">
      {/* 背景：トップのパターンCと同じネットワーク（淡く） */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none opacity-[0.2]">
        <HeroCanvas mode="c" />
      </div>

      <main className={`flex-1 w-full mx-auto px-6 py-16 md:py-24 ${authed ? "max-w-3xl" : "max-w-md"}`}>
        <Link href="/" className="text-xs tracking-[0.15em] text-[#0f766e] hover:underline">
          ← トップへ戻る
        </Link>

        <p className="mt-14 text-[11px] tracking-[0.2em] text-[#7f8ea0]">MEMBER</p>
        <h1 className="mt-3 text-2xl md:text-4xl font-light text-[#1f3a5f] leading-snug">メンバー</h1>

        {authed ? (
          <p className="mt-10 text-sm md:text-base leading-loose text-[#5b6975]">
            メンバー向けの案内を、こちらにまとめる予定です。現在、内容を準備しています。
          </p>
        ) : expected ? (
          <form action={unlockMember} className="mt-10">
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
        ) : (
          <p className="mt-10 text-sm leading-loose text-[#5b6975]">このページは現在準備中です。</p>
        )}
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
