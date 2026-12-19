import type { Metadata } from "next";
import "./globals.css";

// 글꼴은 Pretendard를 외부 주소(CDN)에서 불러와요 (docs/design.md).
const FONT_CSS =
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";

// 브라우저 탭과 단톡방 링크 미리보기에 보이는 제목·설명이에요 (D16).
// 서비스 이름은 아직 정하지 않아서 설명 문구를 써요 (가정).
export const metadata: Metadata = {
  title: "먹을 곳, 다 같이 정해요",
  description:
    "후보는 모두가 나눠 올리고, 투표로 한 곳을 골라요. 링크만 공유하면 가입 없이 참여해요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <link rel="stylesheet" href={FONT_CSS} precedence="default" />
        {children}
      </body>
    </html>
  );
}
