"use client";

import { useActionState, type ReactNode } from "react";
import { startChoosing, type StartChoosingState } from "./actions";
import { BottomSheet } from "./bottom-sheet";
import {
  DEFAULT_VOTE_DURATION_MINUTES,
  MIN_CANDIDATES_TO_CHOOSE,
  VOTE_DURATION_OPTIONS,
} from "@/lib/vote-rules";

const initialState: StartChoosingState = {};

// 연 사람에게만 보이는 "고르기 시작" 영역이에요.
// 상태: 후보 2곳 미만(버튼 못 누름) / 2곳 이상(버튼 → 바텀시트에서 기간 선택)
export function StartChoosingForm({
  meetingId,
  candidateCount,
  method,
  children,
}: {
  meetingId: string;
  candidateCount: number;
  method: string;
  children?: ReactNode; // 주 버튼 위에 놓는 보조 버튼
}) {
  const [state, formAction, pending] = useActionState(
    startChoosing.bind(null, meetingId),
    initialState,
  );
  const canStart = candidateCount >= MIN_CANDIDATES_TO_CHOOSE;

  // 아직 시작할 수 없으면 이유와 눌리지 않는 버튼만 보여 줘요.
  if (!canStart) {
    return (
      <div className="ui-bottom" data-testid="start-choosing-form">
        <p className="ui-sub text-center" data-testid="start-choosing-hint">
          후보가 {MIN_CANDIDATES_TO_CHOOSE}곳 이상 모이면 시작할 수 있어요. (지금{" "}
          {candidateCount}곳)
        </p>
        {children}
        <button
          type="button"
          disabled
          className="ui-primary"
          data-testid="start-choosing-button"
        >
          고르기 시작
        </button>
      </div>
    );
  }

  return (
    <div className="ui-bottom">
      {children}
      <BottomSheet
        title="고르기 시작"
        triggerLabel="고르기 시작"
        triggerClassName="ui-primary"
        triggerTestId="start-choosing-button"
      >
        <form action={formAction} className="ui-sheet-form" data-testid="start-choosing-form">
          {/* 랜덤이면 투표 기간을 받지 않아요 (S10) */}
          {method === "vote" ? (
            <label className="ui-label">
              투표는 언제 마감할까요?
              <select
                name="durationMinutes"
                defaultValue={DEFAULT_VOTE_DURATION_MINUTES}
                className="ui-input"
              >
                {VOTE_DURATION_OPTIONS.map((option) => (
                  <option key={option.minutes} value={option.minutes}>
                    시작하고 {option.label} 뒤
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="ui-sub" data-testid="random-start-hint">
              랜덤 방식이라 투표 기간이 없어요. 시작하면 누구나 &quot;뽑기&quot;를 누를 수 있어요.
            </p>
          )}
          <p className="ui-caption">시작하면 후보를 더 올릴 수 없어요.</p>
          {state.error && <p className="ui-error">{state.error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="ui-primary"
            data-testid="start-choosing-submit"
          >
            {pending ? "시작하는 중…" : "시작하기"}
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
