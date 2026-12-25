import "server-only";
import { createHmac } from "crypto";

// Member ページのパスワードは、環境変数 MEMBER_PASSWORD で設定する。
// ※ パスワードをこのリポジトリに書かないこと。Vercel の Environment Variables に入れる。
export const memberPassword = () => process.env.MEMBER_PASSWORD || null;

export const MEMBER_COOKIE = "member_auth";

// クッキーに入れる確認用の値（パスワード本体は入れない）。パスワードを変えると無効になる
export function memberToken() {
  const pw = memberPassword();
  return pw ? createHmac("sha256", pw).update("member").digest("hex") : null;
}
