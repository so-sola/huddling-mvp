// 투표 결과를 세고 정하는 서버 전용 함수예요 (S11, decisions D9·D13).
import { randomInt } from "node:crypto";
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

// 공동 1등 중 한 곳을 서버에서 뽑아요 (S12, D9).
// 결과가 비어 있을 때만 저장해서, 여러 사람이 동시에 눌러도 결과는 하나만 남아요.
// 돌려주는 값: "drawn" = 내가 뽑아서 저장함, "already" = 이미 결과가 있음, "not_tie" = 뽑을 상황이 아님
export async function drawFromTie(
  db: AdminClient,
  meeting: { id: string; status: string; vote_ends_at: string | null },
  participantId: string,
): Promise<"drawn" | "already" | "not_tie" | "error"> {
  if (meeting.status === "done") return "already";
  if (meeting.status !== "choosing" || !isVoteClosed(meeting.vote_ends_at)) {
    return "not_tie";
  }

  const { maxCount, topCandidateIds } = await tallyVotes(db, meeting.id);
  // 1등이 한 곳이면 뽑기가 아니라 투표로 결정돼요.
  if (maxCount > 0 && topCandidateIds.length === 1) {
    await settleVoteIfClosed(db, meeting);
    return "not_tie";
  }
  if (topCandidateIds.length === 0) return "not_tie";

  // 공동 1등마다 같은 확률이에요. 서버에서 뽑아 브라우저가 조작할 수 없어요.
  const picked = topCandidateIds[randomInt(topCandidateIds.length)];

  const { data: updated, error } = await db
    .from("meetings")
    .update({
      status: "done",
      result_candidate_id: picked,
      result_type: "tie_draw",
      decided_at: new Date().toISOString(),
      drawn_by: participantId,
    })
    .eq("id", meeting.id)
    .eq("status", "choosing")
    .is("result_candidate_id", null)
    .select("id");

  if (error) {
    console.error("뽑기 저장 실패", error);
    return "error";
  }
  // 다른 사람이 먼저 뽑았으면 아무것도 바뀌지 않아요.
  return updated && updated.length > 0 ? "drawn" : "already";
}

// 랜덤 방식: 후보 전체에서 한 곳을 서버가 뽑아요 (S10, D10).
// 결과가 비어 있을 때만 저장해서, 새로고침하거나 동시에 눌러도 결과는 하나예요. 다시 뽑기는 없어요 (PRD 지킬 것 3).
export async function drawRandomCandidate(
  db: AdminClient,
  meeting: { id: string; status: string; method: string },
  participantId: string,
): Promise<"drawn" | "already" | "not_random" | "error"> {
  if (meeting.status === "done") return "already";
  if (meeting.status !== "choosing" || meeting.method !== "random") {
    return "not_random";
  }

  const { data: candidates } = await db
    .from("candidates")
    .select("id")
    .eq("meeting_id", meeting.id);
  if (!candidates || candidates.length === 0) return "not_random";

  // 후보마다 같은 확률이에요. 서버에서 뽑아 브라우저가 조작할 수 없어요.
  const picked = candidates[randomInt(candidates.length)].id;

  const { data: updated, error } = await db
    .from("meetings")
    .update({
      status: "done",
      result_candidate_id: picked,
      result_type: "random",
      decided_at: new Date().toISOString(),
      drawn_by: participantId,
    })
    .eq("id", meeting.id)
    .eq("status", "choosing")
    .eq("method", "random")
    .is("result_candidate_id", null)
    .select("id");

  if (error) {
    console.error("랜덤 뽑기 저장 실패", error);
    return "error";
  }
  return updated && updated.length > 0 ? "drawn" : "already";
}
