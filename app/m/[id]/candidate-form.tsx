"use client";

import { useActionState, useRef } from "react";
import { addCandidate, type AddCandidateState } from "./actions";
import { PlaceFields } from "./place-fields";
import { NOTE_MAX_LENGTH } from "@/lib/candidate-rules";

const initialState: AddCandidateState = {};

// 바텀시트 안의 후보 입력칸이에요. 저장하면 입력칸이 비고 목록이 새로 그려져요.
export function CandidateForm({
  meetingId,
  remaining,
}: {
  meetingId: string;
  remaining: number;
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
      className="flex flex-col gap-3"
      data-testid="candidate-form"
    >
      <p className="ui-caption">앞으로 {remaining}곳 더 올릴 수 있어요.</p>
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
        className="ui-primary"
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
