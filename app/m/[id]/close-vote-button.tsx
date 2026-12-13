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
      className="flex flex-col gap-1 rounded border p-3 text-sm"
      data-testid="close-vote-form"
    >
      <p className="font-semibold">투표 먼저 마감 (모임을 연 사람만 보여요)</p>
      <p className="text-gray-500">
        누르면 바로 투표가 끝나고, 표가 가장 많은 곳이 결과가 돼요.
      </p>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
        data-testid="close-vote-button"
      >
        {pending ? "마감하는 중…" : "먼저 마감"}
      </button>
      {state.error && <p className="text-red-600">{state.error}</p>}
    </form>
  );
}
