import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { methodLabel } from "@/lib/meeting-method";
import { isVoteClosed } from "@/lib/vote-rules";

// /my: 연 사람이 내가 연 모임을 다시 찾는 화면이에요 (S3). 로그인한 사람만 들어와요.
export default function MyMeetingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">내가 연 모임</h1>
      {/* 로그인 정보(쿠키)는 요청 때 읽어야 해서 Suspense 안에 둬요. */}
      <Suspense fallback={<p className="text-sm">불러오는 중…</p>}>
        <MyMeetingList />
      </Suspense>
    </main>
  );
}

const STATUS_LABEL: Record<string, string> = {
  collecting: "후보 받는 중",
  choosing: "고르는 중",
  done: "결과 나옴",
};

async function MyMeetingList() {
  const user = await getCurrentUser();

  // proxy.ts가 먼저 막지만, 한 번 더 확인해요.
  if (!user) {
    redirect("/login");
  }

  const db = createAdminClient();

  // 권한: 내 계정으로 연 모임만 읽어요. 최신순이에요.
  const { data: meetings, error } = await db
    .from("meetings")
    .select("id, name, status, method, vote_ends_at, result_candidate_id")
    .eq("host_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("내 모임 읽기 실패", error);
    return (
      <p className="text-sm text-red-600">
        모임 목록을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.
      </p>
    );
  }

  // 결과가 정해진 모임은 가게 이름(또는 링크)을 함께 보여 줘요.
  const resultIds = (meetings ?? [])
    .map((meeting) => meeting.result_candidate_id)
    .filter((id): id is string => Boolean(id));
  const resultPlace = new Map<string, string>();
  if (resultIds.length > 0) {
    const { data: candidates } = await db
      .from("candidates")
      .select("id, place_text")
      .in("id", resultIds);
    for (const candidate of candidates ?? []) {
      resultPlace.set(candidate.id, candidate.place_text);
    }
  }

  return (
    <>
      {/* 상태: 모임 없음 / 목록 */}
      {!meetings || meetings.length === 0 ? (
        <p className="text-sm text-gray-500" data-testid="no-meetings">
          아직 연 모임이 없어요.
        </p>
      ) : (
        <ul className="flex flex-col gap-2 text-sm" data-testid="my-meeting-list">
          {meetings.map((meeting) => {
            // 투표 마감이 지났는데 아직 결과가 저장되지 않은 모임은, 열어야 결과가 정해져요.
            const voteClosed =
              meeting.status === "choosing" &&
              meeting.method === "vote" &&
              isVoteClosed(meeting.vote_ends_at);
            const place = meeting.result_candidate_id
              ? resultPlace.get(meeting.result_candidate_id)
              : undefined;

            return (
              <li key={meeting.id}>
                <Link
                  href={`/m/${meeting.id}`}
                  className="flex flex-col gap-1 rounded border p-3"
                >
                  <span className="font-semibold">{meeting.name}</span>
                  <span className="text-xs text-gray-500">
                    {voteClosed
                      ? "투표 마감 · 열어서 결과를 확인해 주세요"
                      : (STATUS_LABEL[meeting.status] ?? meeting.status)}
                    {` · ${methodLabel(meeting.method)}`}
                  </span>
                  {place && (
                    <span className="truncate" data-testid="my-result">
                      결과: {place}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <Link
        href="/new"
        className="rounded bg-black px-3 py-2 text-center text-sm font-semibold text-white dark:bg-white dark:text-black"
      >
        모임 열기
      </Link>
    </>
  );
}
