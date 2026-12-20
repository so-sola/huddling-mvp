import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/supabase/server";
import { LogoutButton } from "./logout-button";

// 24×24 아이콘: 문으로 들어가는 화살표(로그인) / 문에서 나가는 화살표(로그아웃)
function Icon({ path }: { path: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

const LOGIN_ICON = "M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l4-4-4-4M14 12H3";
const LOGOUT_ICON = "M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M17 16l4-4-4-4M21 12H10";

async function AuthButton() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Link href="/login" className="ui-gnb-icon" aria-label="로그인" data-testid="header-login">
        <Icon path={LOGIN_ICON} />
      </Link>
    );
  }

  return (
    <LogoutButton email={user.email}>
      <Icon path={LOGOUT_ICON} />
    </LogoutButton>
  );
}

export function Logo() {
  return (
    <Link href="/" className="ui-logo" data-testid="header-logo">
      moimoi
    </Link>
  );
}

// 화면 위의 헤더(GNB)예요. 왼쪽에는 보통 서비스 이름을 글자로 넣고, 필요한 화면은 뒤로가기로 바꿔요.
export function Header({ left = <Logo /> }: { left?: React.ReactNode }) {
  return (
    <div className="ui-gnb">
      {left}
      <div className="ml-auto">
        {/* 로그인 정보(쿠키)는 요청 때 읽어야 해서 Suspense 안에 둬요. */}
        <Suspense fallback={null}>
          <AuthButton />
        </Suspense>
      </div>
    </div>
  );
}
