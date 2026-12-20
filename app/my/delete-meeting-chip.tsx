"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteMeeting } from "../m/[id]/actions";

// "마감" 탭의 모임 삭제예요 (S13). 되돌릴 수 없어서 확인창으로 한 번 물어봐요.
export function DeleteMeetingChip({
  meetingId,
  name,
}: {
  meetingId: string;
  name: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const onClick = () => {
    const message = `"${name}" 모임을 삭제할까요?\n참가자, 후보, 투표, 결과가 모두 지워지고 되돌릴 수 없어요.`;
    if (!window.confirm(message)) return;
    startTransition(async () => {
      const result = await deleteMeeting(meetingId);
      if (result.error) window.alert(result.error);
      // 목록과 탭의 개수를 다시 읽어요.
      else router.refresh();
    });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="ui-chip ui-chip-sm"
      aria-label={`${name} 모임 삭제`}
      data-testid="my-delete-meeting"
    >
      {pending ? "삭제 중…" : "삭제"}
    </button>
  );
}
