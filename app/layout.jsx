import "./globals.css";
import Analytics from "./analytics";

export const metadata = {
  title: "石川 智基 | 医療情報学・医療政策",
  description:
    "京都大学 国際高等教育院附属 データ科学イノベーション教育研究センター 特定准教授。データにもとづいて医療や社会の課題に向き合い、領域を横断した研究と教育に取り組んでいます。",
  openGraph: {
    title: "石川 智基 | 医療情報学・医療政策",
    description:
      "データにもとづく医療の研究と教育。領域を横断した取り組みを紹介します。",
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
