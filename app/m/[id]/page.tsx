import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentParticipant } from "@/lib/participant";
import { CopyLinkButton } from "./copy-link-button";
import { JoinForm } from "./join-form";

const METHOD_LABEL: Record<string, string> = {
  vote: "투표",
  random: "랜덤",
};

// uuid 모양이 아니면 DB에 묻지 않고 바로 "없는 모임"으로 처리해요.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// /m/[id]: 모임 화면이에요.
export default function MeetingPage({ params }: PageProps<"/m/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 p-6">
      {/* 주소의 모임 ID, 로그인 정보, 참가자 쿠키는 요청 때 읽어야 해서 Suspense 안에 둬요. */}
      <Suspense fallback={<p className="text-sm">불러오는 중…</p>}>
        <MeetingContent params={params} />
      </Suspense>
    </main>
  );
}

async function MeetingContent({
  params,
}: {
  params: PageProps<"/m/[id]">["params"];
}) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

  const db = createAdminClient();
  const { data: meeting } = await db
    .from("meetings")
    .select("id, host_id, name, place, date_memo, method")
    .eq("id", id)
    .maybeSingle();

  // 상태: 없는 모임
  if (!meeting) {
    notFound();
  }

  // 지금 이 사람이 이 모임의 참가자인지 확인해요.
  // 연 사람은 로그인 계정, 함께하는 사람은 브라우저 쿠키로 알아봐요 (D3).
  const me = await getCurrentParticipant(meeting);

  // 상태: 이름 입력 (처음 옴 / 이름 중복 안내)
  // 권한: 이름을 적기 전에는 모임 내용을 보여 주지 않아요 (D15).
  if (!me) {
    return <JoinForm meetingId={meeting.id} />;
  }

  // 상태: 모임 화면 (참가자 이름 목록)
  const { data: participants } = await db
    .from("participants")
    .select("id, name, is_host")
    .eq("meeting_id", meeting.id)
    .order("created_at", { ascending: true });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold" data-testid="meeting-name">
          {meeting.name}
        </h1>
        <p className="text-sm text-gray-500">
          <b data-testid="my-name">{me.name}</b>(으)로 참여 중
          {me.is_host && " · 모임을 연 사람"}
        </p>
      </div>

      <dl className="flex flex-col gap-1 text-sm">
        <div>
          <dt className="inline text-gray-500">장소: </dt>
          <dd className="inline" data-testid="meeting-place">
            {meeting.place}
          </dd>
        </div>
        {meeting.date_memo && (
          <div>
            <dt className="inline text-gray-500">날짜: </dt>
            <dd className="inline">{meeting.date_memo}</dd>
          </div>
        )}
        <div>
          <dt className="inline text-gray-500">방식: </dt>
          <dd className="inline" data-testid="meeting-method">
            {METHOD_LABEL[meeting.method] ?? meeting.method}
          </dd>
        </div>
      </dl>

      <section className="flex flex-col gap-1 text-sm">
        <h2 className="font-semibold">
          참가자 ({participants?.length ?? 0}명)
        </h2>
        <ul className="list-disc pl-5" data-testid="participant-list">
          {participants?.map((participant) => (
            <li key={participant.id}>
              {participant.name}
              {participant.is_host && " (모임을 연 사람)"}
              {participant.id === me.id && " · 나"}
            </li>
          ))}
        </ul>
        <p className="text-xs text-gray-500">
          새로 들어온 사람은 새로고침하면 보여요.
        </p>
      </section>

      {/* 링크 복사는 연 사람에게만 보여요 (S2) */}
      {me.is_host && (
        <div className="flex flex-col gap-2 border-t pt-3">
          <p className="text-sm text-gray-500">
            아래 링크를 단톡방에 공유해 주세요.
          </p>
          <CopyLinkButton />
        </div>
      )}
    </div>
  );
}
