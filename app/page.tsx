import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/supabase/server";
import { Friend, Friends } from "./friends";
import { Header, Logo } from "./header";
import { AddDemo, OpenDemo, VoteDemo } from "./landing/demos";

// 핵심 기능 3개예요. 순서는 docs/slices.md의 핵심 흐름(모임 열기 → 후보 올리기 → 고르기)을 따라요.
const FEATURES = [
  {
    who: "모임을 여는 사람",
    tone: "sky",
    title: "링크 하나로 모임을 열어요",
    lines: ["장소와 고르는 방식만 정하면 돼요.", "만든 링크를 단톡방에 공유해요."],
    Demo: OpenDemo,
  },
  {
    who: "함께하는 사람",
    tone: "butter",
    title: "후보는 각자 올려요",
    lines: ["가입 없이 이름만 적고 들어와요.", "한 사람이 최대 3곳까지 올릴 수 있어요."],
    Demo: AddDemo,
  },
  {
    who: "함께 고르는 사람",
    tone: "rose",
    title: "투표로 한 곳을 정해요",
    lines: ["마음에 드는 곳을 한 번 누르면 투표예요.", "동점이면 서비스가 뽑아 줘요."],
    Demo: VoteDemo,
  },
];

function OpenButton({ testId }: { testId: string }) {
  return (
    <Link href="/new" className="ui-primary" data-testid={testId}>
      모임 열기
    </Link>
  );
}

// 로그인한 사람에게만 "내 모임"으로 가는 작은 링크를 보여 줘요. 처음 온 사람은 내 모임이 없어요.
async function MyMeetingsLink() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <Link href="/my" className="ui-caption ui-link" data-testid="my-meetings-link">
      내 모임 보기
    </Link>
  );
}

// 처음 들어오는 사람을 위한 랜딩이에요 (S0, decisions D16).
// 로그인 없이 누구나 봐요. "모임 열기"는 /new로 가고, 로그인 전이면 /login으로 넘어가요 (S1).
export default function Home() {
  return (
    <main className="lp">
      {/* 히어로: 친구 세 색(하늘·버터·로즈)의 파스텔 그라디언트 위에 이름, 한 줄, 버튼만 둬요. */}
      <section className="lp-hero">
        {/* 둥둥 떠다니는 세 친구예요. 꾸밈이라 누를 수 없어요. */}
        <Friend kind="star" className="lp-float lp-float-star" />
        <Friend kind="cloud" className="lp-float lp-float-cloud" />
        <Friend kind="circle" className="lp-float lp-float-circle" />
        <div className="lp-top">
          <Header left={<Logo href="/" />} />
        </div>
        <div className="lp-intro">
          <h1 className="lp-wordmark" data-testid="home-title">
            moimoi
          </h1>
          <p className="lp-tagline">먹을 곳, 다 같이 정해요</p>
          <p>
            모임 때마다 식당 고르기를 도맡는 사람을 위해,
            <br />
            후보는 각자 올리고 투표나 랜덤으로 정해요.
          </p>
          <div className="lp-actions">
            <OpenButton testId="open-meeting-link" />
            {/* 로그인 정보(쿠키)는 요청 때 읽어야 해서 Suspense 안에 둬요. */}
            <Suspense fallback={null}>
              <MyMeetingsLink />
            </Suspense>
          </div>
        </div>
        <a href="#how" className="lp-scroll" aria-label="이용 방법 보기">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 9l8 6 8-6" />
          </svg>
        </a>
      </section>

      <div id="how" className="lp-how">
        <div className="lp-heading">
          <p className="lp-tagline">
            한 사람이 도맡던 일을
            <br />
            셋으로 나눠요
          </p>
          <p className="ui-sub">모임을 열고, 후보를 올리고, 투표로 정해요.</p>
        </div>

        {FEATURES.map(({ who, title, lines, tone, Demo }) => (
          <section key={title} className={`lp-feature lp-${tone}`}>
            <div className="lp-text">
              <span className="ui-badge">{who}</span>
              <h2 className="ui-title">{title}</h2>
              <p>
                {lines[0]}
                <br />
                {lines[1]}
              </p>
            </div>
            <Demo />
          </section>
        ))}
      </div>

      <section className="lp-end">
        <Friends className="h-[112px] w-full" />
        <p className="lp-tagline">다음 모임부터 같이 골라요</p>
        <OpenButton testId="open-meeting-link-bottom" />
        <p className="ui-caption">모임 링크를 받았다면 그 링크로 바로 들어와요.</p>
        <Link href="/privacy" className="ui-caption mt-6 underline" data-testid="privacy-link">
          개인정보처리방침
        </Link>
      </section>
    </main>
  );
}
