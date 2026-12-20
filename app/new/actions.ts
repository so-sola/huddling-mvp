"use server";

import { redirect } from "next/navigation";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_MEETING_METHOD, isMeetingMethod } from "@/lib/meeting-method";
import { parseDeadlineInput } from "@/lib/candidate-deadline";
import {
  DEFAULT_VOTE_DURATION_MINUTES,
  isAllowedVoteDuration,
} from "@/lib/vote-rules";

// 로그아웃하고 로그인 화면으로 보내요.
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export type CreateMeetingState = {
  error?: string;
  values?: {
    name: string;
    hostName: string;
    place: string;
    dateMemo: string;
    method: string;
    deadline: string;
    duration: string;
  };
};

// 모임을 만들고, 연 사람을 참가자로 함께 저장한 뒤 모임 화면으로 보내요.
export async function createMeeting(
  _prevState: CreateMeetingState,
  formData: FormData,
): Promise<CreateMeetingState> {
  // 권한: 로그인한 사람만 모임을 만들어요.
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const values = {
    name: String(formData.get("name") ?? "").trim(),
    hostName: String(formData.get("hostName") ?? "").trim(),
    place: String(formData.get("place") ?? "").trim(),
    dateMemo: String(formData.get("dateMemo") ?? "").trim(),
    // 방식을 고르지 않으면 투표예요 (PRD 지킬 것 1).
    method: String(formData.get("method") || DEFAULT_MEETING_METHOD),
    // 후보 마감 시각(선택)과, 그 시각에 시작하는 투표의 기간 (S8)
    deadline: String(formData.get("deadline") ?? ""),
    duration: String(
      formData.get("durationMinutes") || DEFAULT_VOTE_DURATION_MINUTES,
    ),
  };

  // 입력 확인: 필수 칸 세 개
  const missing = [
    !values.name && "모임 이름",
    !values.hostName && "내 이름",
    !values.place && "장소",
  ].filter(Boolean);
  if (missing.length > 0) {
    return { error: `${missing.join(", ")}을(를) 적어 주세요.`, values };
  }
  if (
    values.name.length > 50 ||
    values.hostName.length > 20 ||
    values.place.length > 100 ||
    values.dateMemo.length > 100
  ) {
    return {
      error:
        "글자 수를 줄여 주세요. (모임 이름 50자, 내 이름 20자, 장소·날짜 100자까지)",
      values,
    };
  }

  if (!isMeetingMethod(values.method)) {
    return { error: "고르는 방식을 다시 골라 주세요.", values };
  }

  const duration = Number(values.duration);
  if (!isAllowedVoteDuration(duration)) {
    return { error: "투표 기간을 다시 골라 주세요.", values };
  }
  const deadline = values.deadline ? parseDeadlineInput(values.deadline) : null;
  if (values.deadline && (!deadline || deadline.getTime() <= Date.now())) {
    return { error: "후보 마감 시각은 지금보다 뒤로 정해 주세요.", values };
  }

  const db = createAdminClient();

  // 모임 저장: 방식은 고른 것(기본 투표), 단계는 후보 받기(collecting)로 시작해요.
  // host_id는 입력값이 아니라 로그인 정보에서 넣어요.
  const { data: meeting, error: meetingError } = await db
    .from("meetings")
    .insert({
      host_id: user.id,
      name: values.name,
      place: values.place,
      date_memo: values.dateMemo || null,
      method: values.method,
      candidate_deadline: deadline?.toISOString() ?? null,
      vote_duration_minutes: duration,
      status: "collecting",
    })
    .select("id")
    .single();

  if (meetingError || !meeting) {
    console.error("모임 저장 실패", meetingError);
    return { error: "모임을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.", values };
  }

  // 연 사람을 참가자로 함께 저장해요.
  const { error: participantError } = await db.from("participants").insert({
    meeting_id: meeting.id,
    name: values.hostName,
    is_host: true,
  });

  if (participantError) {
    console.error("연 사람 참가자 저장 실패", participantError);
    // 참가자가 없는 모임이 남지 않게 방금 만든 모임을 지워요.
    await db.from("meetings").delete().eq("id", meeting.id);
    return { error: "모임을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.", values };
  }

  // redirect는 try 밖에서 불러야 해요.
  redirect(`/m/${meeting.id}?created=1`); // 만든 직후에는 링크 공유 팝업을 보여 줘요
}
