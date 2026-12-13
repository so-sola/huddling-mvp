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
      <p className="rounded border border-green-600 p-3 text-sm">
        <b>{state.email}</b>로 로그인 링크를 보냈어요. 메일함에서 링크를
        눌러 주세요.
      </p>
    );
  }

  // 상태: 입력 전 / 보내기 실패
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        이메일
        <input
          type="email"
          name="email"
          required
          placeholder="me@example.com"
          className="rounded border px-3 py-2"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
      >
        {pending ? "보내는 중…" : "로그인 링크 받기"}
      </button>
      {state.status === "error" && (
        <p className="text-sm text-red-600">{state.message}</p>
      )}
      {linkError && state.status === "idle" && (
        <p className="text-sm text-red-600">
          로그인 링크가 만료됐거나 잘못됐어요. 다시 받아 주세요.
        </p>
      )}
    </form>
  );
}
