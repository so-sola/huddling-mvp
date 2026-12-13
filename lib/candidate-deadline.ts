import type { createAdminClient } from "@/lib/supabase/admin";
import { MIN_CANDIDATES_TO_CHOOSE } from "@/lib/vote-rules";

// 후보 마감 시각 (decisions D7, S8). 마감 시각은 한국 시간으로 적는다고 봐요(가정).
type AdminClient = ReturnType<typeof createAdminClient>;

const KOREA_OFFSET_MS = 9 * 60 * 60 * 1000;
const INPUT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

// 날짜·시각 입력칸의 값(한국 시간)을 저장용 시각으로 바꿔요. 모양이 틀리면 null이에요.
export function parseDeadlineInput(value: string) {
  if (!INPUT_PATTERN.test(value)) return null;
  const date = new Date(`${value}:00+09:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

// 저장된 시각을 날짜·시각 입력칸의 값(한국 시간)으로 바꿔요.
export function toDeadlineInput(isoString: string | null) {
  if (!isoString) return "";
  return new Date(new Date(isoString).getTime() + KOREA_OFFSET_MS)
    .toISOString()
    .slice(0, 16);
}

export type DeadlineMeeting = {
  id: string;
  status: string;
  method: string;
  candidate_deadline: string | null;
  vote_duration_minutes: number;
};

// 화면을 열거나 후보를 올릴 때 마감 시각을 확인해요. 예약 실행은 없어요 (D7).
// - 지났고 후보가 2곳 이상: 고르기를 시작해요. 투표 기간은 지금(처음 알아챈 시각)부터 세요.
// - 지났고 후보가 2곳 미만: 마감 시각을 없애고 후보를 계속 받아요.
export async function applyCandidateDeadline(
  db: AdminClient,
  meeting: DeadlineMeeting,
): Promise<"none" | "started" | "dropped"> {
  if (meeting.status !== "collecting" || !meeting.candidate_deadline) {
    return "none";
  }
  if (Date.now() < new Date(meeting.candidate_deadline).getTime()) {
    return "none";
  }

  const { count, error: countError } = await db
    .from("candidates")
    .select("id", { count: "exact", head: true })
    .eq("meeting_id", meeting.id);
  if (countError) {
    console.error("후보 수 확인 실패", countError);
    return "none";
  }

  const enough = (count ?? 0) >= MIN_CANDIDATES_TO_CHOOSE;
  const voteEndsAt =
    meeting.method === "vote"
      ? new Date(Date.now() + meeting.vote_duration_minutes * 60 * 1000).toISOString()
      : null;

  // 그 사이 연 사람이 마감을 바꿨거나 이미 넘어갔으면 아무것도 바꾸지 않아요.
  const { data: updated, error } = await db
    .from("meetings")
    .update(
      enough
        ? { status: "choosing", vote_ends_at: voteEndsAt }
        : { candidate_deadline: null, deadline_dropped: true },
    )
    .eq("id", meeting.id)
    .eq("status", "collecting")
    .eq("candidate_deadline", meeting.candidate_deadline)
    .select("id");
  if (error) {
    console.error("후보 마감 처리 실패", error);
    return "none";
  }
  if (!updated || updated.length === 0) return "none";
  return enough ? "started" : "dropped";
}
