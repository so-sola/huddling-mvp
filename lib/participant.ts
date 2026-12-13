import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/server";

// 함께하는 사람을 알아보는 방법 (decisions D3)
// - 이름을 적으면 아무도 추측할 수 없는 토큰을 만들어 그 브라우저 쿠키에 저장해요.
// - DB에는 토큰 원본이 아니라 해시만 저장해요. DB가 새어도 토큰을 알 수 없어요.
// - 모임을 연 사람은 토큰 대신 로그인 계정으로 알아봐요.

export const PARTICIPANT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1년 (가정)

// 모임마다 쿠키를 따로 둬요.
export function participantCookieName(meetingId: string) {
  return `hp_${meetingId}`;
}

export function createParticipantToken() {
  return randomBytes(32).toString("base64url");
}

export function hashParticipantToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export type Participant = {
  id: string;
  name: string;
  is_host: boolean;
};

// 지금 요청한 사람이 이 모임의 어떤 참가자인지 찾아요. 아직 참가자가 아니면 null이에요.
export async function getCurrentParticipant(meeting: {
  id: string;
  host_id: string;
}): Promise<Participant | null> {
  const db = createAdminClient();

  // 1) 연 사람: 로그인 계정이 모임의 host_id와 같으면 연 사람 참가자예요.
  const user = await getCurrentUser();
  if (user && user.id === meeting.host_id) {
    const { data } = await db
      .from("participants")
      .select("id, name, is_host")
      .eq("meeting_id", meeting.id)
      .eq("is_host", true)
      .maybeSingle();
    return data;
  }

  // 2) 함께하는 사람: 쿠키의 토큰 해시가 DB와 같으면 그 참가자예요.
  const token = (await cookies()).get(participantCookieName(meeting.id))?.value;
  if (!token) {
    return null;
  }

  const { data } = await db
    .from("participants")
    .select("id, name, is_host")
    .eq("meeting_id", meeting.id)
    .eq("token_hash", hashParticipantToken(token))
    .maybeSingle();
  return data;
}
