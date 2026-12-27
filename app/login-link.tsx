"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// 헤더의 로그인 아이콘이에요. 로그인 후 지금 보던 화면으로 돌아오도록 주소를 붙여요.
export function LoginLink({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // 로그인 화면 자신이나 첫 화면에서는 따로 붙이지 않아요.
  const href =
    pathname && pathname !== "/login" && pathname !== "/" && pathname !== "/home"
      ? `/login?next=${encodeURIComponent(pathname)}`
      : "/login";

  return (
    <Link href={href} className="ui-gnb-icon" aria-label="로그인" data-testid="header-login">
      {children}
    </Link>
  );
}
