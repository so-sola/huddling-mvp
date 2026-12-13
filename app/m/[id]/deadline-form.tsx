"use client";

import { useActionState } from "react";
import { setCandidateDeadline, type DeadlineState } from "./actions";
import { VOTE_DURATION_OPTIONS } from "@/lib/vote-rules";

const initialState: DeadlineState = {};

// 연 사람에게만, 후보 받기 단계에서만 보이는 "후보 마감 시각" 설정이에요 (S8).
export function DeadlineForm({
  meetingId,
  method,
  deadline,
  duration,
}: {
  meetingId: string;
  method: string;
  deadline: string; // 날짜·시각 입력칸 값 (한국 시간), 없으면 ""
  duration: number;
}) {
  const [state, formAction, pending] = useActionState(
    setCandidateDeadline.bind(null, meetingId),
    initialState,
  );

  return (
    <form
      action={formAction}
      className="flex flex-col gap-2 rounded border p-3 text-sm"
      data-testid="deadline-form"
    >
      <p className="font-semibold">후보 마감 시각 (모임을 연 사람만 보여요)</p>
      <label className="flex flex-col gap-1">
        마감 시각 (한국 시간, 비우면 마감 없음)
        <input
          type="datetime-local"
          name="deadline"
          defaultValue={state.deadline ?? deadline}
          className="rounded border px-3 py-2"
        />
      </label>
      {method === "vote" && (
        <label className="flex flex-col gap-1">
          마감 때 시작하는 투표 기간
          <select
            name="durationMinutes"
            defaultValue={state.duration ?? duration}
            className="rounded border px-3 py-2"
          >
            {VOTE_DURATION_OPTIONS.map((option) => (
              <option key={option.minutes} value={option.minutes}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded border px-3 py-2 disabled:opacity-50"
        data-testid="deadline-save"
      >
        {pending ? "저장 중…" : "마감 시각 저장"}
      </button>
      {state.error && <p className="text-red-600">{state.error}</p>}
    </form>
  );
}
