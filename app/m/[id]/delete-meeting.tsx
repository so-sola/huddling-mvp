"use client";

import { useActionState, useState } from "react";
import { deleteMeeting, type DeleteMeetingState } from "./actions";

// 연 사람에게만 보이는 "모임 삭제"예요. 상태: 버튼 / 확인 (S13)
export function DeleteMeeting({ meetingId }: { meetingId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, formAction, pending] = useActionState<DeleteMeetingState>(
    async () => {
      const result = await deleteMeeting(meetingId);
      // 지워졌으면 같은 주소를 새로 열어 "없는 모임"을 보여 줘요.
      if (result.deleted) window.location.reload();
      return result;
    },
    {},
  );

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="self-start text-sm text-red-600 underline"
        data-testid="delete-meeting-button"
      >
        모임 삭제
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="flex flex-col gap-2 rounded border border-red-600 p-3 text-sm"
      data-testid="delete-meeting-confirm"
    >
      <p className="font-semibold">정말 이 모임을 삭제할까요?</p>
      <p className="text-gray-500">
        참가자, 후보, 투표, 결과가 모두 지워지고 되돌릴 수 없어요.
      </p>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-red-600 px-3 py-1 text-white disabled:opacity-50"
          data-testid="delete-meeting-yes"
        >
          {pending ? "삭제 중…" : "삭제"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded border px-3 py-1"
        >
          취소
        </button>
      </div>
      {state.error && <p className="text-red-600">{state.error}</p>}
    </form>
  );
}
