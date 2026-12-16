import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

// 授業ごとのパスワードは、環境変数 TEACHING_PASSWORDS（JSON）で設定する。
// 例: {"medical-informatics":"xxxx","data-analysis":"yyyy"}
// ※ パスワードをこのリポジトリ（公開）に書かないこと。Vercel の Environment Variables に入れる。
function readPasswords() {
  try {
    return JSON.parse(process.env.TEACHING_PASSWORDS || "{}");
  } catch {
    return {};
  }
}

export function passwordFor(slug) {
  const pw = readPasswords()[slug];
  return typeof pw === "string" && pw.length > 0 ? pw : null;
}

// クッキーに入れる確認用の値（パスワード本体は入れない）
export function tokenFor(slug) {
  const pw = passwordFor(slug);
  if (!pw) return null;
  return createHmac("sha256", process.env.TEACHING_PASSWORDS).update(`${slug}\n${pw}`).digest("hex");
}

export function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export const cookieName = (slug) => `tp_${slug}`;
