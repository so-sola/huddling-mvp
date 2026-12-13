"use client";

import { useActionState } from "react";
import { castVote, type CastVoteState } from "./actions";

const initialState: CastVoteState = {};

// 후보 하나에 붙는 투표 버튼이에요. 내가 고른 후보면 "내 선택"으로 보여요.
export function VoteButton({
  meetingId,
  candidateId,
  isMine,
  hasVoted,
}: {
  meetingId: string;
  candidateId: string;
  isMine: boolean;
  hasVoted: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    castVote.bind(null, meetingId, candidateId),
    initialState,
  );

  if (isMine) {
    return (
      <p className="text-sm font-semibold text-blue-600" data-testid="my-vote">
        ✓ 내 선택
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-1">
      <button
        type="submit"
        disabled={pending}
        className="rounded border px-3 py-1 text-sm disabled:opacity-50"
        data-testid="vote-button"
      >
        {pending ? "투표하는 중…" : hasVoted ? "여기로 바꾸기" : "여기에 투표"}
      </button>
      {state.error && <p className="text-xs text-red-600">{state.error}</p>}
    </form>
  );
}
