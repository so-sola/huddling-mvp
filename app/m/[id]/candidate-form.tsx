"use client";

import { useActionState } from "react";
import { addCandidate, type AddCandidateState } from "./actions";
import { NOTE_MAX_LENGTH, PLACE_TEXT_MAX_LENGTH } from "@/lib/candidate-rules";

const initialState: AddCandidateState = {};

// 후보 입력칸이에요. 저장하면 입력칸이 비고 목록이 새로 그려져요.
export function CandidateForm({
  meetingId,
  remaining,
}: {
  meetingId: string;
  remaining: number;
}) {
  const [state, formAction, pending] = useActionState(
    addCandidate.bind(null, meetingId),
    initialState,
  );

  return (
    <form
      action={formAction}
      className="flex flex-col gap-2 rounded border p-3"
      data-testid="candidate-form"
    >
      <p className="text-sm font-semibold">
        후보 올리기 <span className="font-normal">(앞으로 {remaining}곳 더)</span>
      </p>
      <label className="flex flex-col gap-1 text-sm">
        지도 링크나 가게 이름 (필수)
        <textarea
          name="placeText"
          defaultValue={state.placeText}
          maxLength={PLACE_TEXT_MAX_LENGTH}
          rows={2}
          placeholder="지도 앱의 공유 링크를 붙여 넣거나 가게 이름을 적어 주세요"
          className="rounded border px-3 py-2"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        조건·한마디 (선택)
        <input
          name="note"
          defaultValue={state.note}
          maxLength={NOTE_MAX_LENGTH}
          placeholder="매운 거 못 먹어요"
          className="rounded border px-3 py-2"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
      >
        {pending ? "올리는 중…" : "후보 올리기"}
      </button>
      {state.error && (
        <p className="text-sm text-red-600" data-testid="candidate-error">
          {state.error}
        </p>
      )}
    </form>
  );
}
