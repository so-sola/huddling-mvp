"use client";

import { useActionState } from "react";
import { startChoosing, type StartChoosingState } from "./actions";
import {
  DEFAULT_VOTE_DURATION_MINUTES,
  MIN_CANDIDATES_TO_CHOOSE,
  VOTE_DURATION_OPTIONS,
} from "@/lib/vote-rules";

const initialState: StartChoosingState = {};

// 연 사람에게만 보이는 "고르기 시작" 영역이에요.
// 상태: 후보 2곳 미만(버튼 못 누름) / 2곳 이상(기간 선택과 버튼)
export function StartChoosingForm({
  meetingId,
  candidateCount,
  method,
}: {
  meetingId: string;
  candidateCount: number;
  method: string;
}) {
  const [state, formAction, pending] = useActionState(
    startChoosing.bind(null, meetingId),
    initialState,
  );
  const canStart = candidateCount >= MIN_CANDIDATES_TO_CHOOSE;

  return (
    // contents: 아래 주 버튼이 화면 전체를 기준으로 아래에 붙게 해요.
    <form action={formAction} className="ui-contents" data-testid="start-choosing-form">
      <div className="ui-card">
        <div className="ui-card-head">
          <span>고르기 시작</span>
          <span>연 사람만</span>
        </div>
        <div className="ui-card-body">
          {/* 랜덤이면 투표 기간을 받지 않아요 (S10) */}
          {method === "vote" ? (
            <label className="ui-label">
              투표 기간
              <select
                name="durationMinutes"
                defaultValue={DEFAULT_VOTE_DURATION_MINUTES}
                disabled={!canStart}
                className="ui-input"
              >
                {VOTE_DURATION_OPTIONS.map((option) => (
                  <option key={option.minutes} value={option.minutes}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="ui-sub" data-testid="random-start-hint">
              랜덤 방식이라 투표 기간이 없어요. 시작하면 누구나 &quot;뽑기&quot;를 누를 수 있어요.
            </p>
          )}
          {!canStart && (
            <p className="ui-sub" data-testid="start-choosing-hint">
              후보가 {MIN_CANDIDATES_TO_CHOOSE}곳 이상 모이면 시작할 수 있어요. (지금{" "}
              {candidateCount}곳)
            </p>
          )}
          <p className="ui-caption">시작하면 후보를 더 올릴 수 없어요.</p>
          {state.error && <p className="ui-error">{state.error}</p>}
        </div>
      </div>
      <div className={canStart ? "ui-bottom" : "ui-stack"}>
        <button
          type="submit"
          disabled={!canStart || pending}
          className={canStart ? "ui-primary" : "ui-chip ui-center"}
          data-testid="start-choosing-button"
        >
          {pending ? "시작하는 중…" : "고르기 시작"}
        </button>
      </div>
    </form>
  );
}
