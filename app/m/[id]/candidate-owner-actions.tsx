"use client";

import { useActionState, useState } from "react";
import {
  deleteCandidate,
  updateCandidate,
  type DeleteCandidateState,
  type EditCandidateState,
} from "./actions";
import { NOTE_MAX_LENGTH, PLACE_TEXT_MAX_LENGTH } from "@/lib/candidate-rules";

// 내 후보의 "고치기·지우기"예요. 상태: 버튼 / 고치는 중 (S6)
export function CandidateOwnerActions({
  meetingId,
  candidateId,
  placeText,
  note,
}: {
  meetingId: string;
  candidateId: string;
  placeText: string;
  note: string;
}) {
  const [editing, setEditing] = useState(false);

  const [deleteState, deleteAction, deleting] = useActionState<DeleteCandidateState>(
    () => deleteCandidate(meetingId, candidateId),
    {},
  );

  if (editing) {
    return (
      <EditForm
        meetingId={meetingId}
        candidateId={candidateId}
        placeText={placeText}
        note={note}
        onClose={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="mt-2 flex flex-col gap-1">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="rounded border px-3 py-1"
          data-testid="candidate-edit"
        >
          고치기
        </button>
        <form action={deleteAction}>
          <button
            type="submit"
            disabled={deleting}
            className="rounded border px-3 py-1 disabled:opacity-50"
            data-testid="candidate-delete"
          >
            {deleting ? "지우는 중…" : "지우기"}
          </button>
        </form>
      </div>
      {deleteState.error && <p className="text-red-600">{deleteState.error}</p>}
    </div>
  );
}

function EditForm({
  meetingId,
  candidateId,
  placeText,
  note,
  onClose,
}: {
  meetingId: string;
  candidateId: string;
  placeText: string;
  note: string;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    async (prevState: EditCandidateState, formData: FormData) => {
      const result = await updateCandidate(meetingId, candidateId, prevState, formData);
      // 저장되면 입력칸을 닫고 새 내용을 보여 줘요.
      if (result.saved) onClose();
      return result;
    },
    {},
  );

  return (
    <form
      action={formAction}
      className="mt-2 flex flex-col gap-2 border-t pt-2"
      data-testid="candidate-edit-form"
    >
      <p className="font-semibold">고치는 중</p>
      <label className="flex flex-col gap-1">
        지도 링크나 가게 이름 (필수)
        <textarea
          name="placeText"
          defaultValue={state.placeText ?? placeText}
          maxLength={PLACE_TEXT_MAX_LENGTH}
          rows={2}
          className="rounded border px-3 py-2"
        />
      </label>
      <label className="flex flex-col gap-1">
        조건·한마디 (선택)
        <input
          name="note"
          defaultValue={state.note ?? note}
          maxLength={NOTE_MAX_LENGTH}
          className="rounded border px-3 py-2"
        />
      </label>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-black px-3 py-1 text-white disabled:opacity-50 dark:bg-white dark:text-black"
          data-testid="candidate-save"
        >
          {pending ? "저장 중…" : "저장"}
        </button>
        <button type="button" onClick={onClose} className="rounded border px-3 py-1">
          취소
        </button>
      </div>
      {state.error && <p className="text-red-600">{state.error}</p>}
    </form>
  );
}
