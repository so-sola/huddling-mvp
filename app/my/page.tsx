import { NO_NAME_LABEL, splitPlace } from "@/lib/candidate-place";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "../header";
import { TabBar } from "../tab-bar";
import { Friend } from "../friends";
import { DeleteMeetingChip } from "./delete-meeting-chip";
import { getCurrentUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { methodLabel } from "@/lib/meeting-method";
import { formatDeadline, isVoteClosed } from "@/lib/vote-rules";

// /my: 연 사람이 내가 연 모임을 다시 찾는 화면이에요 (S3). 로그인한 사람만 들어와요.
export default function MyMeetingsPage({ searchParams }: PageProps<"/my">) {
  return (
    <main className="ui-page ui-has-tabs">
      <Header />
      <h1 className="ui-title">내가 연 모임</h1>
      {/* 로그인 정보(쿠키)와 주소의 ?tab= 값은 요청 때 읽어야 해서 Suspense 안에 둬요. */}
      <Suspense fallback={<p className="ui-sub">불러오는 중…</p>}>
        <MyMeetingList searchParams={searchParams} />
      </Suspense>
      <div className="ui-tabdock">
        <TabBar current="/my" />
      </div>
    </main>
  );
}

// 빈 상태: 남는 자리 가운데에 별 친구(40px)와 안내 글을 둬요.
function Empty({ testId, children }: { testId: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <Friend kind="star" className="h-10 w-10" />
      <p className="ui-sub" data-testid={testId}>{children}</p>
    </div>
  );
}

// 상태 탭은 3개예요. 랜덤 모임의 "뽑기 전"은 "투표 중"에, 투표 시간이 끝난 모임은 "마감"에 넣어요.
const TABS = [
  { key: "before", label: "투표 전" },
  { key: "voting", label: "투표 중" },
  { key: "closed", label: "마감" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

async function MyMeetingList({
  searchParams,
}: {
  searchParams: PageProps<"/my">["searchParams"];
}) {
  const { tab } = await searchParams;
  const user = await getCurrentUser();

  // proxy.ts가 먼저 막지만, 한 번 더 확인해요.
  if (!user) {
    redirect("/login");
  }

  const db = createAdminClient();

  // 권한: 내 계정으로 연 모임만 읽어요. 최신순이에요.
  const { data: meetings, error } = await db
    .from("meetings")
    .select("id, name, place, status, method, vote_ends_at, result_candidate_id")
    .eq("host_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("내 모임 읽기 실패", error);
    return (
      <p className="ui-error">
        모임 목록을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.
      </p>
    );
  }

  // 상태: 모임 없음
  if (!meetings || meetings.length === 0) {
    return (
      <Empty testId="no-meetings">
        아직 연 모임이 없어요. 아래 &quot;모임 열기&quot;로 시작해 주세요.
      </Empty>
    );
  }

  // 설명 줄에 보여 줄 후보 수, 투표한 사람 수, 결과 가게 이름을 읽어요.
  // 누가 어디에 냈는지는 화면으로 보내지 않아요 (D8).
  const ids = meetings.map((meeting) => meeting.id);
  const [{ data: candidates }, { data: votes }] = await Promise.all([
    db.from("candidates").select("id, meeting_id, place_text").in("meeting_id", ids),
    db.from("votes").select("meeting_id").in("meeting_id", ids),
  ]);
  const countBy = (rows: { meeting_id: string }[] | null) => {
    const counts = new Map<string, number>();
    for (const row of rows ?? []) {
      counts.set(row.meeting_id, (counts.get(row.meeting_id) ?? 0) + 1);
    }
    return counts;
  };
  const candidateCount = countBy(candidates);
  const voteCount = countBy(votes);
  const placeById = new Map(
    (candidates ?? []).map((candidate) => [candidate.id, splitPlace(candidate.place_text).name || NO_NAME_LABEL]),
  );

  const rows = meetings.map((meeting) => {
    const method = methodLabel(meeting.method);
    const base = { id: meeting.id, name: meeting.name };

    if (meeting.status === "collecting") {
      return {
        ...base,
        tab: "before" as TabKey,
        caption: `${meeting.place} · ${method} · 후보 ${candidateCount.get(meeting.id) ?? 0}곳`,
        result: null,
      };
    }

    // 투표 마감이 지났는데 아직 결과가 저장되지 않은 모임은, 열어야 결과가 정해져요.
    const voteClosed =
      meeting.status === "choosing" &&
      meeting.method === "vote" &&
      isVoteClosed(meeting.vote_ends_at);

    if (meeting.status === "choosing" && !voteClosed) {
      const progress =
        meeting.method === "vote"
          ? `${voteCount.get(meeting.id) ?? 0}명 투표`
          : "뽑기 전";
      const until = meeting.vote_ends_at
        ? `${formatDeadline(meeting.vote_ends_at)} 마감`
        : `${meeting.place} · ${method}`;
      return {
        ...base,
        tab: "voting" as TabKey,
        caption: `${until} · ${progress}`,
        result: null,
      };
    }

    const result = meeting.result_candidate_id
      ? (placeById.get(meeting.result_candidate_id) ?? null)
      : null;
    return {
      ...base,
      tab: "closed" as TabKey,
      caption: voteClosed ? "열어서 결과를 확인해 주세요" : `${meeting.place} · ${method}`,
      result,
    };
  });

  // 주소에 탭이 없으면 투표 중을 먼저, 비어 있으면 모임이 있는 첫 탭을 보여 줘요.
  const has = (key: TabKey) => rows.some((row) => row.tab === key);
  const current: TabKey =
    TABS.find((item) => item.key === tab)?.key ??
    (has("voting") ? "voting" : (TABS.find((item) => has(item.key))?.key ?? "before"));
  const shown = rows.filter((row) => row.tab === current);

  return (
    <>
      <nav aria-label="모임 상태" className="ui-segments">
        {TABS.map((item) => (
          <Link
            key={item.key}
            href={`/my?tab=${item.key}`}
            replace
            scroll={false}
            aria-current={item.key === current ? "page" : undefined}
            className="ui-segment"
          >
            {item.label} {rows.filter((row) => row.tab === item.key).length}
          </Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <Empty testId="empty-tab">
          {TABS.find((item) => item.key === current)?.label}인 모임이 없어요
        </Empty>
      ) : (
        <ul className="ui-list" data-testid="my-meeting-list">
          {shown.map((row) => (
            // 삭제 버튼이 링크 안에 들어가지 않게 카드와 링크를 나눠요.
            <li key={row.id} className="ui-list-row">
              <Link href={`/m/${row.id}`} className="ui-list-link">
                <span className="ui-card-text gap-1">
                  <span className="ui-list-title">{row.name}</span>
                  <span className="ui-caption">{row.caption}</span>
                  {row.result && (
                    <span className="ui-caption w-full truncate" data-testid="my-result">
                      결과: {row.result}
                    </span>
                  )}
                </span>
                {/* 끝난 모임은 화살표 자리에 삭제 버튼을 둬요. */}
                {row.tab !== "closed" && (
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 4l6 6-6 6" />
                  </svg>
                )}
              </Link>
              {row.tab === "closed" && <DeleteMeetingChip meetingId={row.id} name={row.name} />}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
