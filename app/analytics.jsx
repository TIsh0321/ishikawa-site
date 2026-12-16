import Script from "next/script";

// Google アナリティクス（GA4）の測定 ID（G- で始まる文字列）をここに入れる。
// 空のままなら、計測用のコードは読み込まれない。
const GA_ID = "G-VWVMTTBWP1";

export default function Analytics() {
  if (!GA_ID) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
      </Script>
    </>
  );
}
