import type { Metadata } from "next";
import { GoogleAnalytics } from "@next/third-parties/google";
import "./globals.css";

// GA4 측정 ID예요. 방문자 화면에 그대로 보이는 공개 값이라 코드에 둬도 괜찮아요.
const GA_ID = "G-VL5SSGB5N7";

// 글꼴은 Pretendard를 외부 주소(CDN)에서 불러와요 (docs/design.md).
const FONT_CSS =
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";

// 브라우저 탭과 단톡방 링크 미리보기에 보이는 제목·설명이에요 (D16).
// 서비스 이름은 moimoi예요.
const TITLE = "moimoi · 먹을 곳, 다 같이 정해요";
const DESCRIPTION = "후보는 모두가 나눠 올리고, 투표나 랜덤으로 한 곳을 정해요. 링크를 받은 사람은 가입 없이 참여해요.";

export const metadata: Metadata = {
  // 미리보기 이미지 주소를 전체 주소로 만들 때 써요.
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000",
  ),
  title: TITLE,
  description: DESCRIPTION,
  // 링크를 단톡방 등에 공유할 때 보여요. 이미지는 app/opengraph-image.png예요.
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: "moimoi",
    locale: "ko_KR",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <link rel="stylesheet" href={FONT_CSS} precedence="default" />
        {children}
      </body>
      {/* 내 컴퓨터에서 개발할 때는 통계에 섞이지 않게 배포 환경에서만 켜요. */}
      {process.env.NODE_ENV === "production" && <GoogleAnalytics gaId={GA_ID} />}
    </html>
  );
}
