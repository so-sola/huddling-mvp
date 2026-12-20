"use client";

import { useActionState, useRef } from "react";
import { addCandidate, type AddCandidateState } from "./actions";
import { PlaceFields } from "./place-fields";
import { NOTE_MAX_LENGTH } from "@/lib/candidate-rules";

const initialState: AddCandidateState = {};

// 후보 입력칸이에요. 저장하면 입력칸이 비고 목록이 새로 그려져요.
export function CandidateForm({
  meetingId,
  remaining,
  primary,
  inSheet,
}: {
  meetingId: string;
  remaining: number;
  primary: boolean; // 함께하는 사람에게는 이 버튼이 화면의 주 버튼이에요
  inSheet?: boolean; // 바텀시트 안이면 시트 제목이 있어서 제목을 다시 쓰지 않아요
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    async (prevState: AddCandidateState, formData: FormData) => {
      const result = await addCandidate(meetingId, prevState, formData);
      // 바텀시트 안에서 올렸으면 저장 뒤 시트를 닫아요.
      if (!result.error) formRef.current?.closest("dialog")?.close();
      return result;
    },
    initialState,
  );

  return (
    <form
      ref={formRef}
      action={formAction}
      className="ui-stack"
      data-testid="candidate-form"
    >
      {inSheet ? (
        <p className="ui-caption">앞으로 {remaining}곳 더 올릴 수 있어요.</p>
      ) : (
        <p className="ui-section">
          후보 올리기 <span className="ui-caption">(앞으로 {remaining}곳 더)</span>
        </p>
      )}
      <PlaceFields name={state.placeName} link={state.mapLink} />
      <label className="ui-label">
        조건·한마디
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
