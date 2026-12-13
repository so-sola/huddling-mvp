import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 브라우저 탭과 단톡방 링크 미리보기에 보이는 제목·설명이에요 (D16).
// 서비스 이름은 아직 정하지 않아서 설명 문구를 써요 (가정).
export const metadata: Metadata = {
  title: "먹을 곳, 다 같이 정해요",
  description:
    "후보는 모두가 나눠 올리고, 투표로 한 곳을 골라요. 링크만 공유하면 가입 없이 참여해요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
