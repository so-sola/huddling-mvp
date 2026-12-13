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
    <form
      action={formAction}
      className="flex flex-col gap-2 rounded border p-3 text-sm"
      data-testid="start-choosing-form"
    >
      <p className="font-semibold">고르기 시작 (모임을 연 사람만 보여요)</p>
      {/* 랜덤이면 투표 기간을 받지 않아요 (S10) */}
      {method === "vote" ? (
      <label className="flex flex-col gap-1">
        투표 기간
        <select
          name="durationMinutes"
          defaultValue={DEFAULT_VOTE_DURATION_MINUTES}
          disabled={!canStart}
          className="rounded border px-3 py-2"
        >
          {VOTE_DURATION_OPTIONS.map((option) => (
            <option key={option.minutes} value={option.minutes}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      ) : (
        <p className="text-gray-500" data-testid="random-start-hint">
          랜덤 방식이라 투표 기간이 없어요. 시작하면 누구나 &quot;뽑기&quot;를 누를 수 있어요.
        </p>
      )}
      <button
        type="submit"
        disabled={!canStart || pending}
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
        data-testid="start-choosing-button"
      >
        {pending ? "시작하는 중…" : "고르기 시작"}
      </button>
      {!canStart && (
        <p className="text-gray-500" data-testid="start-choosing-hint">
          후보가 {MIN_CANDIDATES_TO_CHOOSE}곳 이상 모이면 시작할 수 있어요. (지금{" "}
          {candidateCount}곳)
        </p>
      )}
      <p className="text-xs text-gray-500">
        시작하면 후보를 더 올릴 수 없어요.
      </p>
      {state.error && <p className="text-red-600">{state.error}</p>}
    </form>
  );
}
