"use client";

import { useActionState } from "react";
import { castVote, type CastVoteState } from "./actions";

const initialState: CastVoteState = {};

function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10l4 4 8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// 후보 하나에 붙는 둥근 체크 버튼이에요. 내가 고른 후보는 검게 칠해져 있어요.
export function VoteButton({
  meetingId,
  candidateId,
  isMine,
  hasVoted,
  closed,
}: {
  meetingId: string;
  candidateId: string;
  isMine: boolean;
  hasVoted: boolean;
  closed: boolean; // 투표가 마감되면 누를 수 없는 표시만 보여요
}) {
  const [state, formAction, pending] = useActionState(
    castVote.bind(null, meetingId, candidateId),
    initialState,
  );

  if (isMine) {
    return (
      <span className="ui-check ui-check-on" role="img" aria-label="내 선택" data-testid="my-vote">
        <CheckIcon />
      </span>
    );
  }

  if (closed) {
    return (
      <span className="ui-check" aria-hidden="true">
        <CheckIcon />
      </span>
    );
  }

  return (
    <form action={formAction} className="flex shrink-0 flex-col items-end gap-1">
      <button
        type="submit"
        disabled={pending}
        className="ui-check"
        aria-label={pending ? "투표하는 중" : hasVoted ? "이 곳으로 바꾸기" : "이 곳에 투표"}
        data-testid="vote-button"
      >
        <CheckIcon />
      </button>
      {state.error && <p className="ui-error">{state.error}</p>}
    </form>
  );
}
