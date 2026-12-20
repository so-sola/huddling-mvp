"use client";

import { useActionState, useState } from "react";
import {
  deleteCandidate,
  updateCandidate,
  type DeleteCandidateState,
  type EditCandidateState,
} from "./actions";
import { PlaceFields } from "./place-fields";
import { NO_NAME_LABEL, splitPlace } from "@/lib/candidate-place";
import { NOTE_MAX_LENGTH } from "@/lib/candidate-rules";

// 내 후보의 "수정·삭제"예요. 상태: 버튼 / 고치는 중 (S6)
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
    <div className="ui-stack">
      <div className="ui-wrap">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="ui-chip ui-chip-sm"
          data-testid="candidate-edit"
        >
          수정
        </button>
        {/* 삭제는 되돌릴 수 없어서 한 번 더 물어봐요. */}
        <form
          action={deleteAction}
          onSubmit={(event) => {
            const name = splitPlace(placeText).name || NO_NAME_LABEL;
            if (!window.confirm(`"${name}" 후보를 삭제할까요?\n되돌릴 수 없어요.`)) event.preventDefault();
          }}
        >
          <button
            type="submit"
            disabled={deleting}
            className="ui-chip ui-chip-sm"
            data-testid="candidate-delete"
          >
            {deleting ? "삭제 중…" : "삭제"}
          </button>
        </form>
      </div>
      {deleteState.error && <p className="ui-error">{deleteState.error}</p>}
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
      className="ui-stack w-full"
      data-testid="candidate-edit-form"
    >
      <p className="ui-section">수정 중</p>
      <PlaceFields
        name={state.placeName ?? splitPlace(placeText).name}
        link={state.mapLink ?? splitPlace(placeText).url}
      />
      <label className="ui-label">
        조건·한마디
        <input
          name="note"
          defaultValue={state.note ?? note}
          maxLength={NOTE_MAX_LENGTH}
          className="ui-input"
        />
      </label>
      <div className="ui-wrap">
        <button
          type="submit"
          disabled={pending}
          className="ui-chip ui-chip-on"
          data-testid="candidate-save"
        >
          {pending ? "저장 중…" : "저장"}
        </button>
        <button type="button" onClick={onClose} className="ui-chip">
          취소
        </button>
      </div>
      {state.error && <p className="ui-error">{state.error}</p>}
    </form>
  );
}
