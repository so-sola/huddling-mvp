import Link from "next/link";

// 화면 아래에 떠 있는 탭바예요. 서비스 홈, 로그인, 모임 열기, 내 모임에서 써요. 랜딩(/)에는 없어요.
// "모임 열기"와 "내 모임"은 로그인 전이면 로그인 화면으로 넘어가요 (proxy.ts).
const TABS = [
  { href: "/home", label: "홈", icon: "M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z" },
  { href: "/new", label: "모임 열기", icon: "M12 5v14M5 12h14" },
  { href: "/my", label: "내 모임", icon: "M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01" },
];

export function TabBar({ current }: { current: string }) {
  return (
    <nav aria-label="주요 화면" className="ui-tabbar">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.href === current ? "page" : undefined}
          className="ui-tab"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={tab.icon} />
          </svg>
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
