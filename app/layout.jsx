import "./globals.css";
import Analytics from "./analytics";

export const metadata = {
  title: "石川 智基 | データ科学・医療情報学・医療政策",
  description:
    "京都大学 国際高等教育院附属 データ科学イノベーション教育研究センター 特定准教授。健康・社会・教育へ。データを超えるために、科学する。医療情報学を軸に、領域を横断した研究と教育に取り組んでいます。",
  openGraph: {
    title: "石川 智基 | データ科学・医療情報学・医療政策",
    description:
      "健康・社会・教育へ。データを超えるために、科学する。",
    type: "website",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="ja">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
