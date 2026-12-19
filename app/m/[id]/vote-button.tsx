"use client";

import { useActionState } from "react";
import { castVote, type CastVoteState } from "./actions";

const initialState: CastVoteState = {};

// 후보 하나에 붙는 투표 버튼이에요. 내가 고른 후보는 카드 머리띠에 "내 선택"이 보여서 버튼이 없어요.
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
    return null;
  }

  return (
    <form action={formAction} className="flex shrink-0 flex-col items-end gap-1">
      <button
        type="submit"
        disabled={pending}
        className="ui-chip"
        data-testid="vote-button"
      >
        {pending ? "투표하는 중…" : hasVoted ? "바꾸기" : "투표"}
      </button>
      {state.error && <p className="ui-error">{state.error}</p>}
    </form>
  );
}
