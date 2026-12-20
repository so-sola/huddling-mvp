import { Header, Logo } from "../../header";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentParticipant } from "@/lib/participant";
import { getCurrentUser } from "@/lib/supabase/server";
import { CopyLinkButton } from "./copy-link-button";
import { CopyLinkIcon } from "./copy-link-icon";
import { JoinForm } from "./join-form";
import { CandidateForm } from "./candidate-form";
import { NO_NAME_LABEL, splitPlace } from "@/lib/candidate-place";
import { Friends } from "@/app/friends";
import { MAX_CANDIDATES_PER_PERSON } from "@/lib/candidate-rules";
import { StartChoosingForm } from "./start-choosing-form";
import { CandidateOwnerActions } from "./candidate-owner-actions";
import { MeetingEditForm } from "./meeting-edit-form";
import { DeleteMeeting } from "./delete-meeting";
import {
  applyCandidateDeadline,
  toDeadlineInput,
} from "@/lib/candidate-deadline";
import { RandomDrawButton } from "./random-draw-button";
import { BottomSheet } from "./bottom-sheet";
import { CreatedDialog } from "./created-dialog";
import { remainingLabel } from "@/lib/remaining-time";
import {
  formatDeadline,
  isVoteClosed,
} from "@/lib/vote-rules";
import { VoteButton } from "./vote-button";
import { CloseVoteButton } from "./close-vote-button";
import { DrawButton } from "./draw-button";
import { settleVoteIfClosed } from "@/lib/meeting-result";

const RESULT_TYPE_LABEL: Record<string, string> = {
  vote: "투표로 결정",
  tie_draw: "공동 1등 중 뽑기로 결정",
  random: "랜덤으로 결정",
};

const MEETING_COLUMNS =
  "id, host_id, name, place, date_memo, method, status, vote_ends_at, result_candidate_id, result_type, decided_at, candidate_deadline, vote_duration_minutes, deadline_dropped";

// 누가 고른 후보인지 카드에 적는 말이에요.
function ownerLabel(name: string | undefined, isMe: boolean) {
  return isMe ? "나의 PICK" : `${name ?? "알 수 없음"} PICK`;
}

const METHOD_LABEL: Record<string, string> = {
  vote: "투표",
  random: "랜덤",
};

// uuid 모양이 아니면 DB에 묻지 않고 바로 "없는 모임"으로 처리해요.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// /m/[id]: 모임 화면이에요.
export default function MeetingPage({ params, searchParams }: PageProps<"/m/[id]">) {
  return (
    <main className="ui-page">
      <Header
        left={
          <Suspense fallback={null}>
            <HeaderLeft params={params} />
          </Suspense>
        }
      />
      {/* 주소의 모임 ID, 로그인 정보, 참가자 쿠키는 요청 때 읽어야 해서 Suspense 안에 둬요. */}
      <Suspense fallback={<p className="ui-sub">불러오는 중…</p>}>
        <MeetingContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// 연 사람에게는 로고 대신 "내 모임"으로 돌아가는 버튼을 보여 줘요. 모임 상태에 맞는 탭으로 가요.
// 링크로 들어온 사람은 내 모임이 없어서 로고를 그대로 보여 줘요.
async function HeaderLeft({ params }: { params: PageProps<"/m/[id]">["params"] }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || !UUID_PATTERN.test(id)) return <Logo />;

  const { data: meeting } = await createAdminClient()
    .from("meetings")
    .select("host_id, status, method, vote_ends_at")
    .eq("id", id)
    .maybeSingle();
  if (!meeting || meeting.host_id !== user.id) return <Logo />;

  const closed =
    meeting.status === "done" ||
    (meeting.status === "choosing" && meeting.method === "vote" && isVoteClosed(meeting.vote_ends_at));
  const tab = meeting.status === "collecting" ? "before" : closed ? "closed" : "voting";

  return (
    <Link href={`/my?tab=${tab}`} className="ui-gnb-icon ui-gnb-back" aria-label="내 모임으로 돌아가기" data-testid="header-back">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </Link>
  );
}

async function MeetingContent({
  params,
  searchParams,
}: {
  params: PageProps<"/m/[id]">["params"];
  searchParams: PageProps<"/m/[id]">["searchParams"];
}) {
  const { id } = await params;
  const { created } = await searchParams;
  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

  const db = createAdminClient();
  // Next는 한 화면을 그리는 동안 같은 읽기 요청의 결과를 다시 써요. 마감을 처리한 뒤
  // 바뀐 값을 읽어야 해서, AbortController 신호를 넘겨 그 재사용을 꺼요.
  const loadMeeting = async () =>
    (
      await db
        .from("meetings")
        .select(MEETING_COLUMNS)
        .eq("id", id)
        .abortSignal(new AbortController().signal)
        .maybeSingle()
    ).data;
  let meeting = await loadMeeting();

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

  // 화면을 열 때 후보 마감 시각을 확인해요. 고르기를 시작하거나 마감을 없애요 (S8).
  if ((await applyCandidateDeadline(db, meeting)) !== "none") {
    meeting = (await loadMeeting()) ?? meeting;
  }

  // 화면을 열 때 투표 마감 여부를 확인해요. 1등이 한 곳이면 결과를 저장하고 다시 읽어요 (S11).
  if (await settleVoteIfClosed(db, meeting)) {
    meeting = (await loadMeeting()) ?? meeting;
  }

  // 상태: 모임 화면 (참가자 이름 목록)
  const { data: participants } = await db
    .from("participants")
    .select("id, name, is_host")
    .eq("meeting_id", meeting.id)
    .order("created_at", { ascending: true });

  // 후보 목록 (권한: 여기까지 왔으면 이 모임의 참가자예요)
  const { data: candidates } = await db
    .from("candidates")
    .select("id, participant_id, place_text, note")
    .eq("meeting_id", meeting.id)
    .order("created_at", { ascending: true });

  const participantName = new Map(
    (participants ?? []).map((participant) => [participant.id, participant.name]),
  );
  const myCount = (candidates ?? []).filter(
    (candidate) => candidate.participant_id === me.id,
  ).length;
  const remaining = Math.max(0, MAX_CANDIDATES_PER_PERSON - myCount);
  const isCollecting = meeting.status === "collecting";
  const isChoosing = meeting.status === "choosing";
  const isDone = meeting.status === "done";
  // 방식: 투표면 표 수·투표 버튼, 랜덤이면 "뽑기" 버튼을 보여 줘요 (S10).
  const isVoteMethod = meeting.method === "vote";
  const isRandomMethod = meeting.method === "random";
  const voteClosed =
    isVoteMethod && isChoosing && isVoteClosed(meeting.vote_ends_at);

  // 투표: 서버에서만 표를 읽고, 화면에는 후보별 표 수와 내 선택만 넘겨요.
  // 누가 어디에 냈는지는 화면으로 보내지 않아요 (D8).
  const voteCount = new Map<string, number>();
  let myVoteCandidateId: string | null = null;
  if (isVoteMethod && (isChoosing || isDone)) {
    const { data: votes } = await db
      .from("votes")
      .select("participant_id, candidate_id")
      .eq("meeting_id", meeting.id);
    for (const vote of votes ?? []) {
      voteCount.set(vote.candidate_id, (voteCount.get(vote.candidate_id) ?? 0) + 1);
      if (vote.participant_id === me.id) {
        myVoteCandidateId = vote.candidate_id;
      }
    }
  }

  // 공동 1등 (마감됐는데 결과가 저장되지 않은 경우). 0표면 모든 후보예요 (D9).
  const maxVotes = Math.max(0, ...(candidates ?? []).map((c) => voteCount.get(c.id) ?? 0));
  const tiedCandidates = voteClosed
    ? (candidates ?? []).filter((c) => (voteCount.get(c.id) ?? 0) === maxVotes)
    : [];
  const resultCandidate = isDone
    ? (candidates ?? []).find((c) => c.id === meeting.result_candidate_id)
    : undefined;

  // 1등 표시: 내 선택(검정)과 헷갈리지 않게 본문의 작은 배지로 따로 알려요.
  const rankLabel = (votes: number) => {
    if (!isVoteMethod || !isChoosing) return null;
    if (voteClosed) {
      return votes === maxVotes ? "공동 1등" : null;
    }
    if (maxVotes === 0 || votes !== maxVotes) return null;
    const topCount = (candidates ?? []).filter(
      (c) => (voteCount.get(c.id) ?? 0) === maxVotes,
    ).length;
    return topCount > 1 ? "공동 1등" : "현재 1등";
  };

  const resultPlace = resultCandidate ? splitPlace(resultCandidate.place_text) : null;

  const badge = isDone
    ? "결과"
    : isCollecting
      ? "후보 받기"
      : isVoteMethod && !voteClosed
        ? "투표 중"
        : "뽑기 전";

  // 참가자 이름 배지. 고르는 동안에는 위쪽에, 결과 화면에는 아래에 보여요.
  const participantList = (
    <ul className="ui-people" data-testid="participant-list">
      {participants?.map((participant) => (
        <li key={participant.id} className="ui-badge">
          {participant.name}
          {participant.id === me.id && " · 나"}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="ui-contents">
      {/* 상태: 결과 (가게, 링크, 정해진 방법). 결과는 바꿀 수 없어요 (D13). */}
      {isDone && resultCandidate && resultPlace && (
        <section className="flex flex-1 flex-col justify-center gap-5" data-testid="result-section">
          <div className="ui-head">
            <span className="ui-badge ui-status" data-testid="meeting-status">{badge}</span>
            <p className="ui-sub">
              <span data-testid="meeting-name">{meeting.name}</span>, 여기서 만나요
            </p>
            <p className="ui-display" data-testid="result-place">
              {resultPlace.name || NO_NAME_LABEL}
            </p>
          </div>
          <div className="ui-result">
            {meeting.decided_at && <p className="ui-section">{formatDeadline(meeting.decided_at)}</p>}
            <div className="flex flex-col gap-1">
              {resultCandidate.note && <p>{resultCandidate.note}</p>}
              <p className="ui-caption" data-testid="result-type">
                {RESULT_TYPE_LABEL[meeting.result_type ?? ""] ?? "결정됨"} · 결과가 정해져서 모임이 잠겼어요.
              </p>
            </div>
            {resultPlace.url && (
              <a href={resultPlace.url} target="_blank" rel="noopener noreferrer" className="ui-map-button">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 21s7-6.1 7-11a7 7 0 0 0-14 0c0 4.9 7 11 7 11z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                지도 보기
              </a>
            )}
          </div>
          <Friends className="h-[92px] w-full" />
        </section>
      )}

      {/* 모임을 막 만든 연 사람에게 링크 공유를 알려요 */}
      {me.is_host && created === "1" && <CreatedDialog />}

      {!(isDone && resultCandidate) && (
      <header className={isDone ? "ui-head" : "ui-head ui-hero"}>
        {/* 결과 화면에서는 배지와 모임 이름이 위의 결과 영역에 있어요 */}
        {!(isDone && resultCandidate) && (
          <span className="ui-badge ui-status" data-testid="meeting-status">{badge}</span>
        )}
        <div className="ui-row w-full">
          {!(isDone && resultCandidate) && (
            <h1 className="ui-title" data-testid="meeting-name">{meeting.name}</h1>
          )}
          {/* 지금 참여 중인 내 이름 */}
          <span className="ui-profile" aria-label="참여 중인 이름">
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="10" cy="10" r="10" fill="var(--friend-butter)" />
              <circle cx="8" cy="9" r="1.2" fill="var(--friend-eye)" />
              <circle cx="12" cy="9" r="1.2" fill="var(--friend-eye)" />
            </svg>
            <b data-testid="my-name">{me.name}</b>
          </span>
          {/* 링크 복사는 연 사람에게만 (S2). 결과 화면은 아래 "결과 링크 복사"를 써요. */}
          {me.is_host && !isDone && <CopyLinkIcon />}
        </div>
        <div className="flex w-full flex-col gap-1">
        <p className="ui-sub">
          <span data-testid="meeting-place">{meeting.place}</span>
          {" · "}
          {participants?.length ?? 0}명{" · "}
          <span data-testid="meeting-method">
            {METHOD_LABEL[meeting.method] ?? meeting.method}
          </span>
          {meeting.date_memo && ` · ${meeting.date_memo}`}
        </p>

        {/* 상태: 고르기 단계 (마감 시각 보여 줌) */}
        {isChoosing && meeting.vote_ends_at && (
          <p className="ui-sub" data-testid="vote-ends-at">
            {voteClosed
              ? `투표 마감됨 ${formatDeadline(meeting.vote_ends_at)}`
              : `투표 마감까지 ${remainingLabel(meeting.vote_ends_at)} 남았어요`}
          </p>
        )}

        {/* 상태: 마감 없음 / 마감 시각 보임 / 후보가 부족해 마감이 없어짐 (S8) */}
        {isCollecting && (
          <div className="ui-sub" data-testid="deadline-info">
            {meeting.candidate_deadline ? (
              <p>후보 마감까지 {remainingLabel(meeting.candidate_deadline)} 남았어요</p>
            ) : meeting.deadline_dropped ? (
              <p data-testid="deadline-dropped">
                후보가 2곳이 안 돼서 마감이 없어졌어요. 후보를 더 올릴 수 있어요.
              </p>
            ) : (
              <p>후보 마감: 없음</p>
            )}
          </div>
        )}
        {!isDone && participantList}
        </div>
      </header>
      )}


      {!(isDone && resultCandidate) && (
      <section className="ui-stack" data-testid="candidate-section">
        <h2 className="ui-section">
          {isCollecting && "현재 "}후보 {candidates?.length ?? 0}곳
        </h2>

        {/* 상태: 후보 없음 */}
        {(candidates?.length ?? 0) === 0 ? (
          <p className="ui-sub" data-testid="no-candidates">
            아직 올라온 후보가 없어요. 첫 후보를 올려 주세요.
          </p>
        ) : (
          <ul className="ui-stack" data-testid="candidate-list">
            {candidates?.map((candidate) => {
              const isMyVote = candidate.id === myVoteCandidateId;
              const isMyCandidate = candidate.participant_id === me.id;
              const owner = ownerLabel(
                participantName.get(candidate.participant_id),
                isMyCandidate,
              );
              const votes = voteCount.get(candidate.id) ?? 0;
              const place = splitPlace(candidate.place_text);
              const rank = rankLabel(votes);
              const showVotes = isVoteMethod && (isChoosing || isDone);
              // 체크 자리는 투표 마감 뒤(공동 1등)에도 남겨요.
              const showCheck = showVotes && isChoosing;

              return (
                <li key={candidate.id} className={isMyVote ? "ui-pick ui-mine" : "ui-pick"}>
                  <div className="ui-pick-text">
                    {/* 결과 화면에는 체크 자리가 없어서, 화면 읽기 프로그램용 글자를 남겨요 */}
                    {isMyVote && !showCheck && (
                      <span className="sr-only" data-testid="my-vote">내 선택</span>
                    )}
                    {rank && <span className="ui-badge">{rank}</span>}
                    <p className="ui-name">
                      {place.name || NO_NAME_LABEL}
                    </p>
                    <p className="ui-caption">
                      {[owner, candidate.note].filter(Boolean).join(" · ")}
                      {place.url && (
                        <>
                          {" · "}
                          <a href={place.url} target="_blank" rel="noopener noreferrer" className="ui-link">
                            지도 보기
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                  {showVotes && (
                    <span className="ui-count" data-testid="vote-count">
                      <b>{votes}</b>표
                    </span>
                  )}
                  {showCheck && (
                    <VoteButton
                      meetingId={meeting.id}
                      candidateId={candidate.id}
                      isMine={isMyVote}
                      hasVoted={myVoteCandidateId !== null}
                      closed={voteClosed}
                    />
                  )}
                  {/* 수정·삭제는 내 후보에만, 후보 받기 단계에서만 (S6) */}
                  {isCollecting && isMyCandidate && (
                    <CandidateOwnerActions
                      meetingId={meeting.id}
                      candidateId={candidate.id}
                      placeText={candidate.place_text}
                      note={candidate.note ?? ""}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {/* 연 사람은 목록 끝의 점선 카드를 눌러 시트에서 올려요 */}
        {isCollecting && me.is_host && remaining > 0 && (
          <BottomSheet
            title="후보 올리기"
            triggerLabel={`+ 후보 올리기 (${myCount}/${MAX_CANDIDATES_PER_PERSON})`}
            triggerClassName="ui-add-card"
            triggerTestId="add-candidate-button"
          >
            <p className="ui-sub">
              <b>{meeting.place}</b> 기준으로 가고 싶은 곳을 올려 주세요.
            </p>
            <CandidateForm meetingId={meeting.id} remaining={remaining} primary inSheet />
          </BottomSheet>
        )}
      </section>
      )}

      {/* 상태: 공동 1등의 뽑기 버튼 (참가자 누구나) */}
      {voteClosed && tiedCandidates.length > 0 && (
        <DrawButton meetingId={meeting.id} />
      )}

      {/* 상태: 랜덤 뽑기 (참가자 누구나, 한 번만) (S10, D10) */}
      {isRandomMethod && isChoosing && <RandomDrawButton meetingId={meeting.id} />}

      {/* 상태: 후보 올리기 / 3곳을 다 올림. 연 사람의 올리기는 위 목록의 점선 카드예요. */}
      {isCollecting &&
        (remaining === 0 ? (
          <p className="ui-sub" data-testid="candidate-limit">
            후보를 {MAX_CANDIDATES_PER_PERSON}곳 모두 올렸어요.
          </p>
        ) : me.is_host ? null : (
          <section className="ui-stack">
            <p className="ui-sub">
              <b>{meeting.place}</b> 기준으로 가고 싶은 곳을 올려 주세요.
            </p>
            <CandidateForm meetingId={meeting.id} remaining={remaining} primary />
          </section>
        ))}

      {/* 모임 삭제는 연 사람에게만, 어느 단계에서든 (D5, D14, S13). 후보 받기 때는 "모임 수정" 안에,
          결과가 정해진 뒤에는 "내 모임"의 마감 탭에 있어요. */}
      {me.is_host && !isCollecting && !(isDone && resultCandidate) && <DeleteMeeting meetingId={meeting.id} />}

      {/* 결과 화면의 연 사람 주 버튼 */}
      {me.is_host && isDone && <CopyLinkButton primary label="결과 링크 복사" />}

      {/* 투표 중: 연 사람에게만 "먼저 마감" (D5, D8) */}
      {me.is_host && isVoteMethod && isChoosing && !voteClosed && (
        <CloseVoteButton meetingId={meeting.id} />
      )}

      {/* 후보 받기: 연 사람의 아래 버튼. "모임 수정하기"(시트)와 "고르기 시작" (D5, D7, S10) */}
      {me.is_host && isCollecting && (
        <StartChoosingForm
          meetingId={meeting.id}
          candidateCount={candidates?.length ?? 0}
          method={meeting.method}
        >
          <BottomSheet
            title="모임 수정"
            triggerLabel="모임 수정하기"
            triggerClassName="ui-ghost"
            triggerTestId="edit-meeting-button"
          >
            <MeetingEditForm
              // 저장한 값이 바뀌면 입력칸을 새로 그려요.
              key={`${meeting.method}-${meeting.candidate_deadline}-${meeting.vote_duration_minutes}`}
              meetingId={meeting.id}
              currentMethod={meeting.method}
              deadline={toDeadlineInput(meeting.candidate_deadline)}
              duration={meeting.vote_duration_minutes}
            />
            <DeleteMeeting meetingId={meeting.id} />
          </BottomSheet>
        </StartChoosingForm>
      )}
    </div>
  );
}
