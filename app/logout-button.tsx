"use client";

import { signOut } from "./new/actions";

// 실수로 눌러 로그아웃되면 메일 링크를 다시 받아야 해서 한 번 물어봐요.
// 확인창에 이메일을 넣어 어느 계정인지 알 수 있게 해요.
export function LogoutButton({
  email,
  children,
}: {
  email?: string;
  children: React.ReactNode;
}) {
  const message = email ? `${email}에서 로그아웃할까요?` : "로그아웃할까요?";
  return (
    <form
      action={signOut}
      onSubmit={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      <button type="submit" className="ui-gnb-icon" aria-label="로그아웃" data-testid="header-logout">
        {children}
      </button>
    </form>
  );
}
