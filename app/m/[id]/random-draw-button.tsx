"use client";

import { useActionState } from "react";
import { drawRandom, type DrawRandomState } from "./actions";

const initialState: DrawRandomState = {};

// 랜덤 방식의 "뽑기" 버튼이에요. 참가자 누구나 누를 수 있어요 (D10).
export function RandomDrawButton({ meetingId }: { meetingId: string }) {
  const [state, formAction, pending] = useActionState(
    drawRandom.bind(null, meetingId),
    initialState,
  );

  return (
    <form action={formAction} className="ui-bottom">
      <button
        type="submit"
        disabled={pending}
        className="ui-primary"
        data-testid="random-draw-button"
      >
        {pending ? "뽑는 중…" : "뽑기"}
      </button>
      <p className="ui-caption text-center">
        누가 눌러도 서버가 한 번만 뽑아요. 다시 뽑기는 없어요.
      </p>
      {state.error && <p className="ui-error">{state.error}</p>}
    </form>
  );
}
