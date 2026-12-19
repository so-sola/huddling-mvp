"use client";

import { useActionState } from "react";
import { closeVoteEarly, type CloseVoteState } from "./actions";

const initialState: CloseVoteState = {};

// 연 사람에게만 보이는 "먼저 마감" 버튼이에요.
export function CloseVoteButton({ meetingId }: { meetingId: string }) {
  const [state, formAction, pending] = useActionState(
    closeVoteEarly.bind(null, meetingId),
    initialState,
  );

  return (
    <form
      action={formAction}
      className="flex flex-col items-center gap-1 text-center"
      data-testid="close-vote-form"
    >
      <button
        type="submit"
        disabled={pending}
        className="ui-chip"
        data-testid="close-vote-button"
      >
        {pending ? "마감하는 중…" : "먼저 마감"}
      </button>
      <p className="ui-caption">
        연 사람만 보여요. 누르면 투표가 끝나고 표가 가장 많은 곳이 결과가 돼요.
      </p>
      {state.error && <p className="ui-error">{state.error}</p>}
    </form>
  );
}
