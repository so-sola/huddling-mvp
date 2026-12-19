import Link from "next/link";

// 첫 화면이에요 (S0, decisions D16).
// 로그인 없이 누구나 봐요. "모임 열기"는 /new로 가고, 로그인 전이면 /login으로 넘어가요 (S1).
export default function Home() {
  return (
    <main className="ui-page">
      <div className="flex flex-1 flex-col justify-center gap-5">
      <div className="ui-head">
        <h1 className="ui-title" data-testid="home-title">
          먹을 곳, 다 같이 정해요
        </h1>
        <p className="ui-sub">
          한 사람이 후보를 찾고 의견을 묻느라 애쓰지 않아도 돼요. 후보는 모두가
          나눠 올리고, 투표로 한 곳을 골라요.
        </p>
      </div>

      <ol className="ui-stack">
        {[
          "모임을 열고 링크를 단톡방에 공유해요.",
          "각자 가고 싶은 곳을 최대 3곳까지 올려요.",
          "투표로 한 곳을 정해요. 동점이면 서비스가 뽑아요.",
        ].map((step, index) => (
          <li key={step} className="ui-card ui-card-row">
            <span className="ui-name">{step}</span>
            <span className="ui-badge">{index + 1}</span>
          </li>
        ))}
      </ol>

      <p className="ui-caption">
        모임을 여는 사람만 이메일로 로그인해요. 모임 링크를 받았다면 그 링크로
        바로 들어오면 돼요. 가입은 필요 없어요.
      </p>
      </div>

      <div className="ui-bottom">
        <Link href="/new" className="ui-primary" data-testid="open-meeting-link">
          모임 열기
        </Link>
      </div>
    </main>
  );
}
