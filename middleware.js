import { NextResponse } from "next/server";

// 検索エンジンに載せない（noindex）期間。この日時（日本時間）になると自動で解除される。
// 解除日を変えるときは、この1行だけを書き換える。
const NOINDEX_UNTIL = "2027-02-01T00:00:00+09:00";

export function middleware() {
  const res = NextResponse.next();
  if (Date.now() < new Date(NOINDEX_UNTIL).getTime()) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return res;
}

// 画像や内部ファイルを除く、すべてのページに適用する
export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
