import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/supabase/server";
import { LogoutButton } from "./logout-button";

// 로그인 전: 24×24 유저 선 아이콘이에요.
function UserIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

// 로그인 후: 노란 동그라미 얼굴이에요 (24×24 안에 지름 20px).
function FaceIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="var(--friend-butter)" />
      <circle cx="9.5" cy="11" r="0.85" fill="var(--friend-eye)" />
      <circle cx="14.1" cy="11" r="0.85" fill="var(--friend-eye)" />
    </svg>
  );
}

async function AuthButton() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Link href="/login" className="ui-gnb-icon" aria-label="로그인" data-testid="header-login">
        <UserIcon />
      </Link>
    );
  }

  return (
    <LogoutButton email={user.email}>
      <FaceIcon />
    </LogoutButton>
  );
}

// 서비스 화면에서는 서비스 홈으로, 랜딩에서는 랜딩 맨 위로 가요.
export function Logo({ href = "/home" }: { href?: string }) {
  return (
    <Link href={href} className="ui-logo" data-testid="header-logo">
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
