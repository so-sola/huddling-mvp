"use client";

import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "./actions";

const initialState: LoginState = { status: "idle" };

export function LoginForm({ linkError }: { linkError: boolean }) {
  const [state, formAction, pending] = useActionState(
    sendMagicLink,
    initialState,
  );

  // 상태: 메일 보냄
  if (state.status === "sent") {
    return (
      <p className="ui-card ui-card-body">
        <b>{state.email}</b>로 로그인 링크를 보냈어요. 메일함에서 링크를
        눌러 주세요.
      </p>
    );
  }

  // 상태: 입력 전 / 보내기 실패
  return (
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
      <button
        type="submit"
        disabled={pending}
        className="ui-primary"
      >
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
  );
}
