"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/server";
import {
  PARTICIPANT_COOKIE_MAX_AGE,
  createParticipantToken,
  getCurrentParticipant,
  hashParticipantToken,
  participantCookieName,
} from "@/lib/participant";
import {
  MAX_CANDIDATES_PER_PERSON,
  NOTE_MAX_LENGTH,
} from "@/lib/candidate-rules";
import { readPlace } from "@/lib/candidate-place";
import {
  DEFAULT_VOTE_DURATION_MINUTES,
  MIN_CANDIDATES_TO_CHOOSE,
  isAllowedVoteDuration,
  isVoteClosed,
} from "@/lib/vote-rules";
import {
  drawFromTie,
  drawRandomCandidate,
  settleVoteIfClosed,
} from "@/lib/meeting-result";
import { isMeetingMethod } from "@/lib/meeting-method";
import {
  applyCandidateDeadline,
  parseDeadlineInput,
} from "@/lib/candidate-deadline";

export type JoinState = { error?: string; name?: string };

// 함께하는 사람이 이름을 적고 모임에 들어와요.
export async function joinMeeting(
  meetingId: string,
  _prevState: JoinState,
  formData: FormData,
): Promise<JoinState> {
  const name = String(formData.get("name") ?? "").trim();

  if (!name) {
    return { error: "이름을 적어 주세요.", name };
  }
  if (name.length > 20) {
    return { error: "이름은 20자까지 적을 수 있어요.", name };
  }

  const db = createAdminClient();

  // 모임이 있는지 확인해요. (링크를 아는 사람 누구나 들어올 수 있어요, D2)
  const { data: meeting } = await db
    .from("meetings")
    .select("id, host_id")
    .eq("id", meetingId)
    .maybeSingle();
  if (!meeting) {
    return { error: "모임을 찾을 수 없어요.", name };
  }

  // 이미 참가자라면 새로 만들지 않고 모임 화면으로 보내요.
  const existing = await getCurrentParticipant(meeting);
  if (existing) {
    redirect(`/m/${meetingId}`);
  }

  const token = createParticipantToken();
  const { error } = await db.from("participants").insert({
    meeting_id: meetingId,
    name,
    token_hash: hashParticipantToken(token), // DB에는 해시만 저장해요
    is_host: false,
  });

  if (error) {
    // 23505: 같은 모임에 같은 이름이 이미 있어요 (unique(meeting_id, name))
    if (error.code === "23505") {
      return {
        error: `"${name}"은(는) 이미 이 모임에 있는 이름이에요. 다른 이름을 적어 주세요.`,
        name,
      };
    }
    console.error("참가자 저장 실패", error);
    return { error: "들어가지 못했어요. 잠시 뒤 다시 시도해 주세요.", name };
  }

  // 토큰 원본은 이 브라우저 쿠키에만 저장해요.
  (await cookies()).set(participantCookieName(meetingId), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PARTICIPANT_COOKIE_MAX_AGE,
  });

  redirect(`/m/${meetingId}`);
}

// 후보 마감 시각을 확인할 때 필요한 칸
const DEADLINE_COLUMNS =
  "id, host_id, status, method, candidate_deadline, vote_duration_minutes";

export type AddCandidateState = { error?: string; placeName?: string; mapLink?: string; note?: string };

// 후보 입력 확인 (올리기와 고치기가 같은 규칙을 써요)
function checkNote(note: string) {
  return note.length > NOTE_MAX_LENGTH ? `조건·한마디는 ${NOTE_MAX_LENGTH}자까지 적을 수 있어요.` : null;
}

// 참가자가 후보를 올려요. 모임을 연 사람의 승인은 필요 없어요 (PRD 지킬 것 2).
export async function addCandidate(
  meetingId: string,
  _prevState: AddCandidateState,
  formData: FormData,
): Promise<AddCandidateState> {
  const placeName = String(formData.get("placeName") ?? "").trim();
  const mapLink = String(formData.get("mapLink") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const keep = { placeName, mapLink, note };

  const place = readPlace(placeName, mapLink);
  const invalid = place.error ?? checkNote(note);
  if (invalid || !place.text) {
    return { error: invalid ?? "가게 이름을 적어 주세요.", ...keep };
  }

  const db = createAdminClient();

  const { data: meeting } = await db
    .from("meetings")
    .select(DEADLINE_COLUMNS)
    .eq("id", meetingId)
    .maybeSingle();
  if (!meeting) {
    return { error: "모임을 찾을 수 없어요.", ...keep };
  }

  // 권한: 이 모임의 참가자만 올려요.
  const me = await getCurrentParticipant(meeting);
  if (!me) {
    return { error: "먼저 이름을 적고 모임에 들어와 주세요.", ...keep };
  }

  // 후보를 올릴 때도 마감 시각을 확인해요 (S8). 2곳 미만이면 마감이 없어지고 계속 올려요.
  if ((await applyCandidateDeadline(db, meeting)) === "started") {
    refresh();
    return { error: "후보 마감 시각이 지나 고르기가 시작됐어요.", ...keep };
  }

  // 후보 받기 단계에서만 올려요.
  if (meeting.status !== "collecting") {
    return { error: "후보 받기가 끝났어요.", ...keep };
  }

  // 한 사람 최대 3곳
  const { count } = await db
    .from("candidates")
    .select("id", { count: "exact", head: true })
    .eq("meeting_id", meetingId)
    .eq("participant_id", me.id);
  if ((count ?? 0) >= MAX_CANDIDATES_PER_PERSON) {
    return {
      error: `후보는 한 사람이 ${MAX_CANDIDATES_PER_PERSON}곳까지 올릴 수 있어요.`,
      ...keep,
    };
  }

  const { error } = await db.from("candidates").insert({
    meeting_id: meetingId,
    participant_id: me.id,
    place_text: place.text,
    note: note || null,
  });
  if (error) {
    console.error("후보 저장 실패", error);
    return { error: "후보를 올리지 못했어요. 잠시 뒤 다시 시도해 주세요.", ...keep };
  }

  // 화면을 새 목록으로 다시 그려요. 입력칸은 비워요.
  refresh();
  return {};
}

export type StartChoosingState = { error?: string };

// 연 사람이 고르기를 시작해요. 후보 받기가 닫혀요.
// 투표면 투표 기간을 받아 마감 시각을 정하고, 랜덤이면 기간 없이 바로 "뽑기"가 열려요 (S10).
export async function startChoosing(
  meetingId: string,
  _prevState: StartChoosingState,
  formData: FormData,
): Promise<StartChoosingState> {
  const db = createAdminClient();

  const { data: meeting } = await db
    .from("meetings")
    .select("id, host_id, status, method")
    .eq("id", meetingId)
    .maybeSingle();
  if (!meeting) {
    return { error: "모임을 찾을 수 없어요." };
  }

  // 권한: 연 사람만 시작해요.
  const me = await getCurrentParticipant(meeting);
  if (!me?.is_host) {
    return { error: "모임을 연 사람만 고르기를 시작할 수 있어요." };
  }

  if (meeting.status !== "collecting") {
    return { error: "이미 고르기가 시작됐어요." };
  }

  // 후보가 2곳 이상이어야 해요.
  const { count } = await db
    .from("candidates")
    .select("id", { count: "exact", head: true })
    .eq("meeting_id", meetingId);
  if ((count ?? 0) < MIN_CANDIDATES_TO_CHOOSE) {
    return {
      error: `후보가 ${MIN_CANDIDATES_TO_CHOOSE}곳 이상 있어야 고르기를 시작할 수 있어요.`,
    };
  }

  // 투표: 마감 시각 = 지금 + 고른 기간. (버튼을 누른 순간에 서버에서 계산해요)
  // 랜덤: 투표 기간이 없어서 마감 시각을 비워 둬요.
  let voteEndsAt: string | null = null;
  if (meeting.method === "vote") {
    const minutes = Number(
      formData.get("durationMinutes") ?? DEFAULT_VOTE_DURATION_MINUTES,
    );
    if (!isAllowedVoteDuration(minutes)) {
      return { error: "투표 기간을 다시 골라 주세요." };
    }
    voteEndsAt = new Date(Date.now() + minutes * 60 * 1000).toISOString();
  }

  // 아직 후보 받기 단계일 때만 바꿔요. 두 번 눌러도 한 번만 바뀌어요.
  const { data: updated, error } = await db
    .from("meetings")
    .update({ status: "choosing", vote_ends_at: voteEndsAt })
    .eq("id", meetingId)
    .eq("status", "collecting")
    .select("id");

  if (error) {
    console.error("고르기 시작 실패", error);
    return { error: "고르기를 시작하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }
  if (!updated || updated.length === 0) {
    return { error: "이미 고르기가 시작됐어요." };
  }

  refresh();
  return {};
}

export type CastVoteState = { error?: string };

// 참가자가 후보 하나에 투표해요. 이미 투표했으면 고른 후보만 바꿔요 (1인 1표, D8).
export async function castVote(
  meetingId: string,
  candidateId: string,
): Promise<CastVoteState> {
  const db = createAdminClient();

  const { data: meeting } = await db
    .from("meetings")
    .select("id, host_id, status, vote_ends_at, method")
    .eq("id", meetingId)
    .maybeSingle();
  if (!meeting) {
    return { error: "모임을 찾을 수 없어요." };
  }

  // 권한: 이 모임의 참가자만 투표해요. 표는 항상 "나"의 것으로만 저장해요.
  const me = await getCurrentParticipant(meeting);
  if (!me) {
    return { error: "먼저 이름을 적고 모임에 들어와 주세요." };
  }

  // 투표 방식의 고르기 단계에서, 마감 전에만 투표해요.
  if (meeting.status !== "choosing" || meeting.method !== "vote") {
    return { error: "지금은 투표할 수 없어요." };
  }
  if (isVoteClosed(meeting.vote_ends_at)) {
    refresh();
    return { error: "투표가 마감됐어요." };
  }

  // 고른 후보가 이 모임의 후보인지 확인해요.
  const { data: candidate } = await db
    .from("candidates")
    .select("id")
    .eq("id", candidateId)
    .eq("meeting_id", meetingId)
    .maybeSingle();
  if (!candidate) {
    return { error: "후보를 찾을 수 없어요." };
  }

  // 표가 없으면 새로 넣고, 있으면 고른 후보만 바꿔요.
  const { error } = await db.from("votes").upsert(
    {
      meeting_id: meetingId,
      participant_id: me.id,
      candidate_id: candidateId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "meeting_id,participant_id" },
  );
  if (error) {
    console.error("투표 저장 실패", error);
    return { error: "투표하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }

  refresh();
  return {};
}

export type CloseVoteState = { error?: string };

// 연 사람이 투표를 먼저 마감해요. 마감 시각을 "지금"으로 당기고 바로 결과를 정해요 (D8, S11).
export async function closeVoteEarly(meetingId: string): Promise<CloseVoteState> {
  const db = createAdminClient();

  const { data: meeting } = await db
    .from("meetings")
    .select("id, host_id, status, vote_ends_at, method")
    .eq("id", meetingId)
    .maybeSingle();
  if (!meeting) {
    return { error: "모임을 찾을 수 없어요." };
  }

  // 권한: 연 사람만 먼저 마감해요.
  const me = await getCurrentParticipant(meeting);
  if (!me?.is_host) {
    return { error: "모임을 연 사람만 먼저 마감할 수 있어요." };
  }

  // 먼저 마감은 투표 방식에만 있어요. 랜덤은 "뽑기"로 정해요 (S10).
  if (meeting.method !== "vote") {
    return { error: "랜덤 방식에는 투표 마감이 없어요." };
  }

  if (meeting.status !== "choosing" || isVoteClosed(meeting.vote_ends_at)) {
    refresh();
    return { error: "이미 투표가 마감됐어요." };
  }

  const now = new Date().toISOString();
  const { data: updated, error } = await db
    .from("meetings")
    .update({ vote_ends_at: now })
    .eq("id", meetingId)
    .eq("status", "choosing")
    .select("id, status, vote_ends_at");
  if (error || !updated?.[0]) {
    console.error("먼저 마감 실패", error);
    return { error: "마감하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }

  // 1등이 한 곳이면 바로 결과를 저장해요. 공동 1등이면 저장하지 않아요 (S12).
  await settleVoteIfClosed(db, updated[0]);

  refresh();
  return {};
}

export type DrawTieState = { error?: string };

// 참가자 누구나 공동 1등 중 한 곳을 뽑아요. 뽑기는 서버에서 한 번만 해요 (D9).
export async function drawTie(meetingId: string): Promise<DrawTieState> {
  const db = createAdminClient();

  const { data: meeting } = await db
    .from("meetings")
    .select("id, host_id, status, vote_ends_at, method")
    .eq("id", meetingId)
    .maybeSingle();
  if (!meeting) {
    return { error: "모임을 찾을 수 없어요." };
  }

  // 권한: 이 모임의 참가자만 뽑아요.
  const me = await getCurrentParticipant(meeting);
  if (!me) {
    return { error: "먼저 이름을 적고 모임에 들어와 주세요." };
  }

  // 공동 1등 뽑기는 투표 방식에만 있어요.
  if (meeting.method !== "vote") {
    return { error: "지금은 뽑기를 할 수 없어요." };
  }

  const outcome = await drawFromTie(db, meeting, me.id);

  // 내가 뽑았든 다른 사람이 먼저 뽑았든, 화면을 새로 그려 같은 결과를 보여 줘요.
  refresh();
  if (outcome === "not_tie") {
    return { error: "지금은 뽑기를 할 수 없어요." };
  }
  if (outcome === "error") {
    return { error: "뽑지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }
  return {};
}

export type ChangeMethodState = { error?: string; saved?: boolean };

// 연 사람이 후보를 받는 동안 고르는 방식을 바꿔요 (D5, S10).
export async function changeMethod(
  meetingId: string,
  _prevState: ChangeMethodState,
  formData: FormData,
): Promise<ChangeMethodState> {
  const method = String(formData.get("method") ?? "");
  if (!isMeetingMethod(method)) {
    return { error: "고르는 방식을 다시 골라 주세요." };
  }

  const db = createAdminClient();
  const { data: meeting } = await db
    .from("meetings")
    .select(DEADLINE_COLUMNS)
    .eq("id", meetingId)
    .maybeSingle();
  if (!meeting) {
    return { error: "모임을 찾을 수 없어요." };
  }

  // 권한: 연 사람만 바꿔요. 함께하는 사람은 못 바꿔요 (D5).
  const me = await getCurrentParticipant(meeting);
  if (!me?.is_host) {
    return { error: "모임을 연 사람만 방식을 바꿀 수 있어요." };
  }

  // 마감 시각이 지났으면 먼저 반영해요 (S8).
  await applyCandidateDeadline(db, meeting);

  // 후보 받기 단계에서만 바꿔요.
  const { data: updated, error } = await db
    .from("meetings")
    .update({ method })
    .eq("id", meetingId)
    .eq("status", "collecting")
    .select("id");
  if (error) {
    console.error("방식 바꾸기 실패", error);
    return { error: "방식을 바꾸지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }
  if (!updated || updated.length === 0) {
    refresh();
    return { error: "고르기가 시작돼서 방식을 바꿀 수 없어요." };
  }

  refresh();
  return { saved: true };
}

export type DrawRandomState = { error?: string };

// 랜덤 방식: 참가자 누구나 "뽑기"를 눌러요. 서버가 한 번만 뽑아요 (D10, PRD 지킬 것 3).
export async function drawRandom(meetingId: string): Promise<DrawRandomState> {
  const db = createAdminClient();

  const { data: meeting } = await db
    .from("meetings")
    .select("id, host_id, status, method")
    .eq("id", meetingId)
    .maybeSingle();
  if (!meeting) {
    return { error: "모임을 찾을 수 없어요." };
  }

  // 권한: 이 모임의 참가자만 뽑아요.
  const me = await getCurrentParticipant(meeting);
  if (!me) {
    return { error: "먼저 이름을 적고 모임에 들어와 주세요." };
  }

  const outcome = await drawRandomCandidate(db, meeting, me.id);

  // 내가 뽑았든 다른 사람이 먼저 뽑았든, 화면을 새로 그려 같은 결과를 보여 줘요.
  refresh();
  if (outcome === "not_random") {
    return { error: "지금은 뽑기를 할 수 없어요." };
  }
  if (outcome === "error") {
    return { error: "뽑지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }
  return {};
}

export type EditCandidateState = {
  error?: string;
  saved?: boolean;
  placeName?: string;
  mapLink?: string;
  note?: string;
};

// 고치기·지우기 공통 확인: 참가자이고, 아직 후보 받기 단계여야 해요.
// 본인 후보인지는 수정·삭제 조건(participant_id)으로 확인해요.
async function checkCandidateChange(meetingId: string) {
  const db = createAdminClient();

  const { data: meeting } = await db
    .from("meetings")
    .select(DEADLINE_COLUMNS)
    .eq("id", meetingId)
    .maybeSingle();
  if (!meeting) {
    return { error: "모임을 찾을 수 없어요." };
  }

  const me = await getCurrentParticipant(meeting);
  if (!me) {
    return { error: "먼저 이름을 적고 모임에 들어와 주세요." };
  }

  // 마감 시각이 지났으면 고르기가 시작된 것이라 더 못 바꿔요 (S8).
  const started = (await applyCandidateDeadline(db, meeting)) === "started";
  if (started || meeting.status !== "collecting") {
    refresh();
    return { error: "후보 받기가 끝나서 고치거나 지울 수 없어요." };
  }

  return { db, me };
}

// 올린 사람이 자기 후보를 고쳐요 (S6, D14).
export async function updateCandidate(
  meetingId: string,
  candidateId: string,
  _prevState: EditCandidateState,
  formData: FormData,
): Promise<EditCandidateState> {
  const placeName = String(formData.get("placeName") ?? "").trim();
  const mapLink = String(formData.get("mapLink") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const keep = { placeName, mapLink, note };

  const place = readPlace(placeName, mapLink);
  const invalid = place.error ?? checkNote(note);
  if (invalid || !place.text) {
    return { error: invalid ?? "가게 이름을 적어 주세요.", ...keep };
  }

  const check = await checkCandidateChange(meetingId);
  if (!check.db) {
    return { error: check.error, ...keep };
  }

  // 권한: 내가 올린 후보만 바뀌어요. 연 사람도 남의 후보는 못 바꿔요 (D5).
  const { data: updated, error } = await check.db
    .from("candidates")
    .update({ place_text: place.text, note: note || null })
    .eq("id", candidateId)
    .eq("meeting_id", meetingId)
    .eq("participant_id", check.me.id)
    .select("id");
  if (error) {
    console.error("후보 고치기 실패", error);
    return { error: "후보를 고치지 못했어요. 잠시 뒤 다시 시도해 주세요.", ...keep };
  }
  if (!updated || updated.length === 0) {
    return { error: "내가 올린 후보만 고칠 수 있어요.", ...keep };
  }

  refresh();
  return { saved: true };
}

export type DeleteCandidateState = { error?: string };

// 올린 사람이 자기 후보를 지워요 (S6, D14).
export async function deleteCandidate(
  meetingId: string,
  candidateId: string,
): Promise<DeleteCandidateState> {
  const check = await checkCandidateChange(meetingId);
  if (!check.db) {
    return { error: check.error };
  }

  const { data: deleted, error } = await check.db
    .from("candidates")
    .delete()
    .eq("id", candidateId)
    .eq("meeting_id", meetingId)
    .eq("participant_id", check.me.id)
    .select("id");
  if (error) {
    console.error("후보 지우기 실패", error);
    return { error: "후보를 지우지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }
  if (!deleted || deleted.length === 0) {
    refresh();
    return { error: "내가 올린 후보만 지울 수 있어요." };
  }

  refresh();
  return {};
}

export type DeadlineState = {
  error?: string;
  deadline?: string;
  duration?: number;
};

// 연 사람이 후보를 받는 동안 마감 시각과 투표 기간을 정하거나 바꿔요 (D7, S8).
export async function setCandidateDeadline(
  meetingId: string,
  _prevState: DeadlineState,
  formData: FormData,
): Promise<DeadlineState> {
  const input = String(formData.get("deadline") ?? "");
  const rawDuration = formData.get("durationMinutes"); // 랜덤 방식이면 없어요.
  const duration = rawDuration === null ? undefined : Number(rawDuration);
  const keep = { deadline: input, duration };

  if (duration !== undefined && !isAllowedVoteDuration(duration)) {
    return { error: "투표 기간을 다시 골라 주세요.", ...keep };
  }
  const deadline = input ? parseDeadlineInput(input) : null;
  if (input && (!deadline || deadline.getTime() <= Date.now())) {
    return { error: "후보 마감 시각은 지금보다 뒤로 정해 주세요.", ...keep };
  }

  const db = createAdminClient();
  const { data: meeting } = await db
    .from("meetings")
    .select(DEADLINE_COLUMNS)
    .eq("id", meetingId)
    .maybeSingle();
  if (!meeting) {
    return { error: "모임을 찾을 수 없어요.", ...keep };
  }

  // 권한: 연 사람만 정하고 바꿔요.
  const me = await getCurrentParticipant(meeting);
  if (!me?.is_host) {
    return { error: "모임을 연 사람만 마감 시각을 바꿀 수 있어요.", ...keep };
  }

  // 이미 지난 마감이 있으면 먼저 반영해요.
  await applyCandidateDeadline(db, meeting);

  const { data: updated, error } = await db
    .from("meetings")
    .update({
      candidate_deadline: deadline?.toISOString() ?? null,
      deadline_dropped: false,
      ...(duration !== undefined && { vote_duration_minutes: duration }),
    })
    .eq("id", meetingId)
    .eq("status", "collecting")
    .select("id");
  if (error) {
    console.error("마감 시각 저장 실패", error);
    return { error: "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.", ...keep };
  }

  refresh();
  if (!updated || updated.length === 0) {
    return { error: "고르기가 시작돼서 마감 시각을 바꿀 수 없어요." };
  }
  return {};
}

export type DeleteMeetingState = { error?: string; deleted?: boolean };

// 연 사람이 모임을 지워요. 참가자·후보·투표는 DB가 함께 지워요 (D5, D14, S13).
export async function deleteMeeting(
  meetingId: string,
): Promise<DeleteMeetingState> {
  // 권한: 로그인 계정이 모임을 연 계정이어야 해요.
  const user = await getCurrentUser();
  if (!user) {
    return { error: "모임을 연 사람만 삭제할 수 있어요." };
  }

  const db = createAdminClient();
  const { data: deleted, error } = await db
    .from("meetings")
    .delete()
    .eq("id", meetingId)
    .eq("host_id", user.id)
    .select("id");
  if (error) {
    console.error("모임 삭제 실패", error);
    return { error: "모임을 삭제하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }
  if (!deleted || deleted.length === 0) {
    return { error: "모임을 연 사람만 삭제할 수 있어요." };
  }

  // 화면은 브라우저가 새로고침해서 "없는 모임"을 보여 줘요.
  return { deleted: true };
}
