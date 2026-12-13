// 투표 결과를 세고 정하는 서버 전용 함수예요 (S11, decisions D9·D13).
import { createAdminClient } from "@/lib/supabase/admin";
import { isVoteClosed } from "@/lib/vote-rules";

type AdminClient = ReturnType<typeof createAdminClient>;

// 후보별 표 수와 1등 후보들을 세요. 0표면 모든 후보가 공동 1등이에요 (D9).
export async function tallyVotes(db: AdminClient, meetingId: string) {
  const [{ data: candidates }, { data: votes }] = await Promise.all([
    db.from("candidates").select("id").eq("meeting_id", meetingId),
    db.from("votes").select("candidate_id").eq("meeting_id", meetingId),
  ]);

  const counts = new Map<string, number>();
  for (const candidate of candidates ?? []) counts.set(candidate.id, 0);
  for (const vote of votes ?? []) {
    counts.set(vote.candidate_id, (counts.get(vote.candidate_id) ?? 0) + 1);
  }

  const maxCount = Math.max(0, ...counts.values());
  const topCandidateIds = [...counts.entries()]
    .filter(([, count]) => count === maxCount)
    .map(([id]) => id);

  return { counts, maxCount, topCandidateIds };
}

// 투표가 마감됐고 1등이 한 곳이면 결과를 저장하고 모임을 "결과 나옴"(done)으로 바꿔요.
// 화면을 열 때와 "먼저 마감"을 누를 때 불러요. 예약 실행은 쓰지 않아요 (D8).
// 공동 1등이면 아무것도 저장하지 않아요. 뽑기는 S12에서 해요.
export async function settleVoteIfClosed(
  db: AdminClient,
  meeting: { id: string; status: string; vote_ends_at: string | null },
) {
  if (meeting.status !== "choosing" || !isVoteClosed(meeting.vote_ends_at)) {
    return false;
  }

  const { maxCount, topCandidateIds } = await tallyVotes(db, meeting.id);
  if (maxCount === 0 || topCandidateIds.length !== 1) {
    return false;
  }

  // 아직 결과가 없을 때만 한 번 저장해요. 여러 사람이 동시에 열어도 한 번만 바뀌어요.
  const { error } = await db
    .from("meetings")
    .update({
      status: "done",
      result_candidate_id: topCandidateIds[0],
      result_type: "vote",
      decided_at: new Date().toISOString(),
    })
    .eq("id", meeting.id)
    .eq("status", "choosing")
    .is("result_candidate_id", null);

  if (error) {
    console.error("결과 저장 실패", error);
    return false;
  }
  return true;
}
