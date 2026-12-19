"use client";

import { useActionState } from "react";
import { addCandidate, type AddCandidateState } from "./actions";
import { NOTE_MAX_LENGTH, PLACE_TEXT_MAX_LENGTH } from "@/lib/candidate-rules";

const initialState: AddCandidateState = {};

// 후보 입력칸이에요. 저장하면 입력칸이 비고 목록이 새로 그려져요.
export function CandidateForm({
  meetingId,
  remaining,
  primary,
}: {
  meetingId: string;
  remaining: number;
  primary: boolean; // 함께하는 사람에게는 이 버튼이 화면의 주 버튼이에요
}) {
  const [state, formAction, pending] = useActionState(
    addCandidate.bind(null, meetingId),
    initialState,
  );

  return (
    <form
      action={formAction}
      className="ui-stack"
      data-testid="candidate-form"
    >
      <p className="ui-section">
        후보 올리기 <span className="ui-caption">(앞으로 {remaining}곳 더)</span>
      </p>
      <label className="ui-label">
        지도 링크나 가게 이름 (필수)
        <textarea
          name="placeText"
          defaultValue={state.placeText}
          maxLength={PLACE_TEXT_MAX_LENGTH}
          rows={2}
          placeholder="지도 앱의 공유 링크를 붙여 넣거나 가게 이름을 적어 주세요"
          className="ui-input"
        />
      </label>
      <label className="ui-label">
        조건·한마디 (선택)
        <input
          name="note"
          defaultValue={state.note}
          maxLength={NOTE_MAX_LENGTH}
          placeholder="매운 거 못 먹어요"
          className="ui-input"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className={primary ? "ui-primary" : "ui-chip ui-center"}
      >
        {pending ? "올리는 중…" : "후보 올리기"}
      </button>
      {state.error && (
        <p className="ui-error" data-testid="candidate-error">
          {state.error}
        </p>
      )}
    </form>
  );
}
