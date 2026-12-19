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
    <form action={formAction} className="flex flex-1 flex-col gap-5">
      <div className="ui-head">
        <h1 className="ui-title">모임에 들어가기</h1>
      <p className="ui-sub">
          모임 안에서 보일 이름을 적어 주세요. 가입은 필요 없어요.
        </p>
      </div>
      <label className="ui-label">
        내 이름
        <input
          name="name"
          defaultValue={state.name}
          maxLength={20}
          placeholder="준호"
          className="ui-input"
        />
      </label>
      {state.error && (
        <p className="ui-error" data-testid="join-error">
          {state.error}
        </p>
      )}
      <div className="ui-bottom">
      <button
        type="submit"
        disabled={pending}
        className="ui-primary"
      >
        {pending ? "들어가는 중…" : "들어가기"}
      </button>
      </div>
    </form>
  );
}
