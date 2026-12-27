import type { Metadata } from "next";
import { Header } from "../header";
import { ContactButton } from "./contact-button";

export const metadata: Metadata = {
  title: "개인정보처리방침 · moimoi",
};

const SECTIONS = [
  {
    title: "1. 모으는 정보",
    items: [
      "구글로 로그인하면 구글 계정의 이메일 주소, 이름, 프로필 사진 주소를 받아요. 모임을 여는 사람만 로그인해요.",
      "모임을 만들면 모임 이름, 장소, 날짜 메모, 정하는 방식을 저장해요.",
      "함께하는 사람이 입력한 이름, 올린 후보(가게 이름, 지도 링크, 한마디), 투표 내용을 저장해요.",
      "함께하는 사람은 로그인하지 않아요. 같은 사람인지 알아보려고 브라우저에 확인용 값(쿠키)을 저장해요.",
      "서비스를 어떻게 쓰는지 알아보려고 Google Analytics로 방문 정보(본 화면, 접속한 경로, 사용 기기와 브라우저, 대략적인 지역)를 모아요. 이름이나 이메일은 모으지 않아요.",
    ],
  },
  {
    title: "2. 쓰는 곳",
    items: [
      "로그인하고, 내가 연 모임을 보여 주는 데 써요.",
      "모임의 후보와 투표를 모아 결과를 보여 주는 데 써요.",
      "방문 정보는 어느 화면이 많이 쓰이는지, 어디서 들어오는지 알아보고 서비스를 고치는 데만 써요.",
      "광고에 쓰거나 다른 곳에 팔지 않아요.",
    ],
  },
  {
    title: "3. 보관하는 기간",
    items: [
      "모임 정보와 입력한 내용은 삭제를 요청할 때까지 보관해요.",
      "삭제를 요청하면 로그인 정보와 내가 연 모임의 데이터를 지워요.",
    ],
  },
  {
    title: "4. 맡기는 곳",
    items: [
      "Supabase: 로그인 정보와 모임 데이터를 저장해요.",
      "Vercel: 서비스를 인터넷에 올려 두는 데 써요.",
      "Google: 구글 로그인을 처리하고, Google Analytics로 방문 정보를 모아요.",
    ],
  },
  {
    title: "5. 지우거나 문의하기",
    items: [
      "내 정보를 보거나 지우고 싶으면 아래 문의 보내기 버튼으로 알려 주세요.",
    ],
  },
] as const;

// /privacy: 개인정보처리방침이에요. 구글 로그인 앱을 게시할 때 주소가 필요해요.
// 로그인 없이 누구나 봐요.
export default function PrivacyPage() {
  return (
    <main className="ui-page">
      <Header />
      <div className="ui-head">
        <h1 className="ui-title">개인정보처리방침</h1>
        <p className="ui-sub">
          moimoi는 모임에서 먹을 곳을 정하는 서비스예요. 필요한 정보만
          모으고, 어디에 쓰는지 아래에 적었어요.
        </p>
      </div>
      <div className="flex flex-col gap-6 pb-10">
        {SECTIONS.map((section) => (
          <section key={section.title} className="flex flex-col gap-2">
            <h2 className="ui-step-title">{section.title}</h2>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              {section.items.map((item) => (
                <li key={item} className="ui-sub">
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ))}
        <ContactButton />
        <p className="ui-sub">시행일: 2026년 12월 27일</p>
      </div>
    </main>
  );
}
