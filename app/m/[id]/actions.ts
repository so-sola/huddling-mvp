"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  PARTICIPANT_COOKIE_MAX_AGE,
  createParticipantToken,
  getCurrentParticipant,
  hashParticipantToken,
  participantCookieName,
} from "@/lib/participant";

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
