"use client";

import { useActionState } from "react";
import { drawTie, type DrawTieState } from "./actions";

const initialState: DrawTieState = {};

// 공동 1등 화면의 "뽑기로 결정하기" 버튼이에요. 참가자 누구나 누를 수 있어요.
export function DrawButton({ meetingId }: { meetingId: string }) {
  const [state, formAction, pending] = useActionState(
    drawTie.bind(null, meetingId),
    initialState,
  );

  return (
    <form action={formAction} className="ui-bottom">
      <button
        type="submit"
        disabled={pending}
        className="ui-primary"
        data-testid="draw-button"
      >
        {pending ? "뽑는 중…" : "뽑기로 결정하기"}
      </button>
      <p className="ui-caption text-center">
        누가 눌러도 서버가 한 번만 뽑아요. 다시 뽑기는 없어요.
      </p>
      {state.error && <p className="ui-error">{state.error}</p>}
    </form>
  );
}
