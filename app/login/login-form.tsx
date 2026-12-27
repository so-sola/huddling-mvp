"use client";

import { useActionState, useSyncExternalStore } from "react";
import { sendMagicLink, signInWithGoogle, type LoginState } from "./actions";

const initialState: LoginState = { status: "idle" };

// 이메일 링크 로그인을 화면에 보일지예요.
// 구글 로그인이 잘 되는 걸 확인한 뒤에 false로 바꾸면 화면에서 빠져요.
const SHOW_EMAIL_LOGIN = true;

// 카카오톡 안에서 연 화면(인앱 브라우저)인지 확인해요.
// 서버에서는 알 수 없어서 false로 두고, 브라우저에서 다시 확인해요.
function useIsKakaoInApp() {
  return useSyncExternalStore(
    () => () => {},
    () => /KAKAOTALK/i.test(navigator.userAgent),
    () => false,
  );
}

function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export function LoginForm({
  linkError,
  googleError,
  next,
}: {
  linkError: boolean;
  googleError: boolean;
  next: string;
}) {
  const [state, formAction, pending] = useActionState(
    sendMagicLink,
    initialState,
  );
  const isKakao = useIsKakaoInApp();

  // 카카오톡 안에서는 구글이 로그인을 막아요. 외부 브라우저로 열도록 안내해요.
  if (isKakao) {
    const openExternal = () => {
      window.location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(window.location.href)}`;
    };
    return (
      <div className="ui-login-form" data-testid="kakao-notice">
        <p className="ui-card ui-card-body">
          카카오톡 안에서는 구글 로그인이 안 돼요. 아래 버튼을 눌러 사파리나
          크롬 같은 다른 브라우저로 열어 주세요.
        </p>
        <button type="button" onClick={openExternal} className="ui-primary">
          다른 브라우저로 열기
        </button>
        <p className="ui-sub">
          버튼이 안 되면 오른쪽 아래의 점 세 개(⋮) 메뉴에서 &ldquo;다른
          브라우저로 열기&rdquo;를 눌러 주세요.
        </p>
      </div>
    );
  }

  // 상태: 메일 보냄
  if (state.status === "sent") {
    return (
      <p className="ui-card ui-card-body">
        <b>{state.email}</b>로 로그인 링크를 보냈어요. 메일함에서 링크를
        눌러 주세요.
      </p>
    );
  }

  return (
    <div className="ui-login-form">
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <button type="submit" className="ui-google" data-testid="google-login">
          <GoogleLogo />
          Google로 로그인
        </button>
      </form>
      {googleError && (
        <p className="ui-error">
          구글 로그인을 마치지 못했어요. 다시 시도해 주세요.
        </p>
      )}

      {SHOW_EMAIL_LOGIN && (
        <form action={formAction} className="ui-login-form">
          <label className="ui-label">
            이메일
            <input
              type="email"
              name="email"
              required
              placeholder="me@example.com"
              className="ui-input"
            />
          </label>
          <button type="submit" disabled={pending} className="ui-primary">
            {pending ? "보내는 중…" : "로그인 링크 받기"}
          </button>
          {state.status === "error" && (
            <p className="ui-error">{state.message}</p>
          )}
          {linkError && state.status === "idle" && (
            <p className="ui-error">
              로그인 링크가 만료됐거나 잘못됐어요. 다시 받아 주세요.
            </p>
          )}
        </form>
      )}
    </div>
  );
}
