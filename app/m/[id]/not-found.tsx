import { Header } from "../../header";
import Link from "next/link";

// 상태: 없는 모임 (잘못된 링크이거나, 연 사람이 지운 모임) (S2, S13)
export default function MeetingNotFound() {
  return (
    <main className="ui-page">
      <Header />
      <h1 className="ui-title" data-testid="meeting-not-found">
        없는 모임이에요
      </h1>
      <p className="ui-sub">
        링크가 잘못됐거나 모임을 연 사람이 지웠어요.
      </p>
      <Link href="/home" className="ui-chip ui-center">
        홈으로
      </Link>
    </main>
  );
}
