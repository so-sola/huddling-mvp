import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { CopyLinkButton } from "./copy-link-button";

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
      {/* 주소의 모임 ID와 로그인 정보는 요청 때 읽어야 해서 Suspense 안에 둬요. */}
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

  // 권한: 로그인한 사람이 이 모임을 연 사람일 때만 모임 정보를 보여 줘요.
  const user = await getCurrentUser();
  const isHost = user?.id === meeting.host_id;

  // 함께하는 사람의 참여 화면(이름 입력)은 S4에서 만들어요.
  // 이름을 적기 전에는 모임 내용을 보여 주지 않아요 (D15).
  if (!isHost) {
    return (
      <p className="text-sm" data-testid="guest-placeholder">
        참여 화면은 준비 중이에요.
      </p>
    );
  }

  // 상태: 모임 정보와 링크 복사 (연 사람)
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-xl font-semibold" data-testid="meeting-name">
        {meeting.name}
      </h1>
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
      <p className="text-sm text-gray-500">
        아래 링크를 단톡방에 공유해 주세요.
      </p>
      <CopyLinkButton />
    </div>
  );
}
