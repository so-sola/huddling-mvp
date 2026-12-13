"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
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
  PLACE_TEXT_MAX_LENGTH,
} from "@/lib/candidate-rules";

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

export type AddCandidateState = { error?: string; placeText?: string; note?: string };

// 참가자가 후보를 올려요. 모임을 연 사람의 승인은 필요 없어요 (PRD 지킬 것 2).
export async function addCandidate(
  meetingId: string,
  _prevState: AddCandidateState,
  formData: FormData,
): Promise<AddCandidateState> {
  const placeText = String(formData.get("placeText") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const keep = { placeText, note };

  if (!placeText) {
    return { error: "지도 링크나 가게 이름을 적어 주세요.", ...keep };
  }
  if (placeText.length > PLACE_TEXT_MAX_LENGTH) {
    return {
      error: `지도 링크나 가게 이름은 ${PLACE_TEXT_MAX_LENGTH}자까지 적을 수 있어요.`,
      ...keep,
    };
  }
  if (note.length > NOTE_MAX_LENGTH) {
    return {
      error: `조건·한마디는 ${NOTE_MAX_LENGTH}자까지 적을 수 있어요.`,
      ...keep,
    };
  }

  const db = createAdminClient();

  const { data: meeting } = await db
    .from("meetings")
    .select("id, host_id, status")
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
    place_text: placeText,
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
