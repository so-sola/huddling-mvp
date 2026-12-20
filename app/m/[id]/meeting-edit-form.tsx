"use client";

import { useActionState, useRef, useState } from "react";
import { changeMethod, setCandidateDeadline, type DeadlineState } from "./actions";
import { MEETING_METHODS } from "@/lib/meeting-method";
import { VOTE_DURATION_OPTIONS } from "@/lib/vote-rules";

const initialState: DeadlineState = {};

// "모임 수정" 시트의 입력칸이에요. 연 사람에게만, 후보 받기 단계에서만 보여요 (D5, S8, S10).
export function MeetingEditForm({
  meetingId,
  currentMethod,
  deadline,
  duration,
}: {
  meetingId: string;
  currentMethod: string;
  deadline: string; // 날짜·시각 입력칸 값 (한국 시간), 없으면 ""
  duration: number;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [method, setMethod] = useState(currentMethod);
  const [state, formAction, pending] = useActionState(
    async (prevState: DeadlineState, formData: FormData) => {
      // 마감 시각을 먼저 저장해요. 잘못 적었으면 방식도 바꾸지 않아요.
      const saved = await setCandidateDeadline(meetingId, prevState, formData);
      if (saved.error) return saved;
      if (formData.get("method") !== currentMethod) {
        const changed = await changeMethod(meetingId, {}, formData);
        if (changed.error) return { ...saved, error: changed.error };
      }
      // 저장되면 시트를 닫아요.
      formRef.current?.closest("dialog")?.close();
      return saved;
    },
    initialState,
  );

  return (
    <form ref={formRef} action={formAction} className="ui-sheet-form" data-testid="meeting-edit-form">
      <fieldset className="ui-label">
        <legend className="mb-2">고르는 방식</legend>
        <div className="ui-radio-row py-2">
          {MEETING_METHODS.map((option) => (
            <label key={option.value} className="ui-radio">
              <input
                type="radio"
                name="method"
                value={option.value}
                defaultChecked={method === option.value}
                onChange={() => setMethod(option.value)}
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="ui-label">
        후보는 언제까지 받을까요?
        <input
          type="datetime-local"
          name="deadline"
          defaultValue={state.deadline ?? deadline}
          className="ui-input"
        />
        <span className="ui-caption">한국 시간이에요. 비우면 마감 없이 직접 시작해요.</span>
      </label>
      {method === "vote" && (
        <label className="ui-label">
          투표는 언제 마감할까요?
          <select name="durationMinutes" defaultValue={state.duration ?? duration} className="ui-input">
            {VOTE_DURATION_OPTIONS.map((option) => (
              <option key={option.minutes} value={option.minutes}>
                시작하고 {option.label} 뒤
              </option>
            ))}
          </select>
        </label>
      )}
      <p className="ui-caption">고르기를 시작하면 바꿀 수 없어요.</p>
      {state.error && <p className="ui-error">{state.error}</p>}
      <button type="submit" disabled={pending} className="ui-primary" data-testid="meeting-save">
        {pending ? "저장 중…" : "저장"}
      </button>
    </form>
  );
}
