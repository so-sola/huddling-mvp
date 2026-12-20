import Link from "next/link";
import { Friend, Friends } from "../friends";
import { Header } from "../header";
import { TabBar } from "../tab-bar";

// 이용 순서 카드예요. 앞의 두 장은 나란히, 마지막 장은 가로로 꽉 채워요.
const STEPS = [
  {
    title: "모임 열기",
    text: "링크를 단톡방에 공유해요",
    friend: "cloud",
  },
  {
    title: "후보 올리기",
    text: "각자 최대 3곳까지 올려요",
    friend: "star",
  },
  {
    title: "한 곳 정하기",
    text: "투표로 정해요. 동점이면 서비스가 뽑아요",
    friend: "circle",
  },
] as const;

// /home: 서비스 홈이에요 (S0, decisions D16). 처음 온 사람이 보는 랜딩(/)과는 따로예요.
// 로그인 없이 누구나 봐요. "모임 열기"는 /new로 가고, 로그인 전이면 /login으로 넘어가요 (S1).
export default function Home() {
  return (
    <main className="ui-page ui-home">
      <Header />
      <header className="flex flex-col items-center gap-3 text-center">
        <div>
          <p className="ui-sub">먹을 곳, 다 같이 정해요</p>
          <h1 className="ui-display" data-testid="home-title">
            moimoi
          </h1>
        </div>
        <p className="ui-bubble">오늘 뭐 먹지?</p>
        <Friends />
      </header>

      <section className="ui-panel" aria-label="이용 순서">
        <ol className="grid grid-cols-2 gap-2">
          {STEPS.map((step, index) => (
            <li key={step.title} className="ui-step">
              <span className="ui-badge">{index + 1}</span>
              <h2 className="ui-step-title">{step.title}</h2>
              <p className="ui-caption">{step.text}</p>
              <Friend kind={step.friend} className="ui-step-icon" />
            </li>
          ))}
        </ol>
      </section>

      <div className="ui-dock">
        <Link href="/new" className="ui-primary" data-testid="open-meeting-link">
          모임 열기
        </Link>
        <TabBar current="/home" />
      </div>
    </main>
  );
}
