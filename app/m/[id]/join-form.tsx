"use client";

import { useActionState } from "react";
import { joinMeeting, type JoinState } from "./actions";

const initialState: JoinState = {};

// 이름 입력 화면이에요. 상태: 처음 옴 / 이름 중복 안내 / 저장 중
export function JoinForm({ meetingId }: { meetingId: string }) {
  const [state, formAction, pending] = useActionState(
    joinMeeting.bind(null, meetingId),
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <h1 className="text-xl font-semibold">모임에 들어가기</h1>
      <p className="text-sm text-gray-500">
        모임 안에서 보일 이름을 적어 주세요. 가입은 필요 없어요.
      </p>
      <label className="flex flex-col gap-1 text-sm">
        내 이름
        <input
          name="name"
          defaultValue={state.name}
          maxLength={20}
          placeholder="준호"
          className="rounded border px-3 py-2"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
      >
        {pending ? "들어가는 중…" : "들어가기"}
      </button>
      {state.error && (
        <p className="text-sm text-red-600" data-testid="join-error">
          {state.error}
        </p>
      )}
    </form>
  );
}
