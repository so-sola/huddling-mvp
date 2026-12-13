import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentParticipant } from "@/lib/participant";
import { CopyLinkButton } from "./copy-link-button";
import { JoinForm } from "./join-form";
import { CandidateForm } from "./candidate-form";
import { LinkifiedText } from "./linkified-text";
import { MAX_CANDIDATES_PER_PERSON } from "@/lib/candidate-rules";
import { StartChoosingForm } from "./start-choosing-form";
import { CandidateOwnerActions } from "./candidate-owner-actions";
import { MethodForm } from "./method-form";
import { DeleteMeeting } from "./delete-meeting";
import { DeadlineForm } from "./deadline-form";
import {
  applyCandidateDeadline,
  toDeadlineInput,
} from "@/lib/candidate-deadline";
import { RandomDrawButton } from "./random-draw-button";
import { formatDeadline, isVoteClosed } from "@/lib/vote-rules";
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
        <div>
          <dt className="inline text-gray-500">단계: </dt>
          <dd className="inline" data-testid="meeting-status">
            {isCollecting ? "후보 받는 중" : isChoosing ? "고르는 중" : "결과 나옴"}
          </dd>
        </div>
      </dl>

      {/* 상태: 고르기 단계 (마감 시각 보여 줌) */}
      {isChoosing && meeting.vote_ends_at && (
        <p className="rounded border p-2 text-sm" data-testid="vote-ends-at">
          후보 받기가 끝났어요. 투표 마감:{" "}
          <b>{formatDeadline(meeting.vote_ends_at)}</b>
          <br />
          {/* 상태: 투표 전 / 투표함 / 마감돼서 투표 안 됨 */}
          <span data-testid="vote-state">
            {voteClosed
              ? "투표가 마감됐어요. 더는 투표할 수 없어요."
              : myVoteCandidateId
                ? "투표했어요. 마감 전까지 다른 후보로 바꿀 수 있어요."
                : "아래 후보 중 한 곳을 골라 투표해 주세요. (1인 1표)"}
          </span>
        </p>
      )}

      {/* 투표 중: 연 사람에게만 "먼저 마감" (D5, D8) */}
      {me.is_host && isVoteMethod && isChoosing && !voteClosed && (
        <CloseVoteButton meetingId={meeting.id} />
      )}

      {/* 상태: 공동 1등 (후보들과 뽑기 버튼, 참가자 누구나) */}
      {voteClosed && tiedCandidates.length > 0 && (
        <section className="flex flex-col gap-2 rounded border p-3 text-sm" data-testid="tie-section">
          <h2 className="font-semibold">
            공동 1등 ({tiedCandidates.length}곳, 각 {maxVotes}표)
          </h2>
          <ul className="list-disc pl-5">
            {tiedCandidates.map((candidate) => (
              <li key={candidate.id}>
                <LinkifiedText text={candidate.place_text} />
              </li>
            ))}
          </ul>
          <DrawButton meetingId={meeting.id} />
        </section>
      )}

      {/* 상태: 마감 없음 / 마감 시각 보임 / 후보가 부족해 마감이 없어짐 (S8) */}
      {isCollecting && (
        <div className="text-sm" data-testid="deadline-info">
          {meeting.candidate_deadline ? (
            <p>
              후보 마감: <b>{formatDeadline(meeting.candidate_deadline)}</b>
              <span className="block text-xs text-gray-500">
                지나면 후보가 2곳 이상일 때 고르기가 시작돼요.
              </span>
            </p>
          ) : meeting.deadline_dropped ? (
            <p className="rounded border p-2" data-testid="deadline-dropped">
              후보가 2곳이 안 돼서 마감이 없어졌어요. 후보를 더 올릴 수 있어요.
            </p>
          ) : (
            <p className="text-gray-500">후보 마감: 없음</p>
          )}
        </div>
      )}

      {/* 상태: 랜덤 뽑기 (참가자 누구나, 한 번만) (S10, D10) */}
      {isRandomMethod && isChoosing && (
        <section className="flex flex-col gap-2 rounded border p-3 text-sm" data-testid="random-section">
          <h2 className="font-semibold">랜덤으로 한 곳 뽑기</h2>
          <p className="text-gray-500">
            후보 {candidates?.length ?? 0}곳 중 한 곳을 같은 확률로 뽑아요. 아무나 눌러도 돼요.
          </p>
          <RandomDrawButton meetingId={meeting.id} />
        </section>
      )}

      {/* 상태: 결과 (가게, 링크, 정해진 방법). 결과는 바꿀 수 없어요 (D13). */}
      {isDone && resultCandidate && (
        <section className="flex flex-col gap-1 rounded border-2 border-black p-3 text-sm" data-testid="result-section">
          <p className="text-xs text-gray-500">최종 결과</p>
          <p className="text-base font-semibold" data-testid="result-place">
            <LinkifiedText text={resultCandidate.place_text} />
          </p>
          {resultCandidate.note && (
            <p className="text-gray-500">조건: {resultCandidate.note}</p>
          )}
          <p data-testid="result-type">
            {RESULT_TYPE_LABEL[meeting.result_type ?? ""] ?? "결정됨"}
            {meeting.decided_at && ` · ${formatDeadline(meeting.decided_at)}`}
          </p>
          <p className="text-xs text-gray-500">결과가 정해져서 모임이 잠겼어요.</p>
        </section>
      )}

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

      <section className="flex flex-col gap-2 text-sm" data-testid="candidate-section">
        <h2 className="font-semibold">후보 ({candidates?.length ?? 0}곳)</h2>

        {/* 상태: 후보 없음 */}
        {(candidates?.length ?? 0) === 0 ? (
          <p className="text-gray-500" data-testid="no-candidates">
            아직 올라온 후보가 없어요. 첫 후보를 올려 주세요.
          </p>
        ) : (
          <ul className="flex flex-col gap-2" data-testid="candidate-list">
            {candidates?.map((candidate) => (
              <li key={candidate.id} className="rounded border p-2">
                <LinkifiedText text={candidate.place_text} />
                {candidate.note && (
                  <p className="text-gray-500">조건: {candidate.note}</p>
                )}
                <p className="text-xs text-gray-500">
                  올린 사람: {participantName.get(candidate.participant_id) ?? "알 수 없음"}
                  {candidate.participant_id === me.id && " (나)"}
                </p>
                {/* 고치기·지우기는 내 후보에만, 후보 받기 단계에서만 (S6) */}
                {isCollecting && candidate.participant_id === me.id && (
                  <CandidateOwnerActions
                    meetingId={meeting.id}
                    candidateId={candidate.id}
                    placeText={candidate.place_text}
                    note={candidate.note ?? ""}
                  />
                )}
                {isVoteMethod && (isChoosing || isDone) && (
                  <div className="mt-2 flex items-center justify-between gap-2 border-t pt-2">
                    <span data-testid="vote-count">
                      {voteCount.get(candidate.id) ?? 0}표
                    </span>
                    {voteClosed || isDone ? (
                      candidate.id === myVoteCandidateId && (
                        <span className="text-xs text-gray-500">내가 고른 곳</span>
                      )
                    ) : (
                      <VoteButton
                        meetingId={meeting.id}
                        candidateId={candidate.id}
                        isMine={candidate.id === myVoteCandidateId}
                        hasVoted={myVoteCandidateId !== null}
                      />
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {/* 상태: 목록과 입력칸 (장소를 함께 보여 줌) / 3곳을 다 올림 */}
        {isCollecting &&
          (remaining > 0 ? (
            <>
              <p className="text-gray-500">
                장소: <b>{meeting.place}</b> · 이 장소를 기준으로 가고 싶은
                곳을 올려 주세요.
              </p>
              <CandidateForm meetingId={meeting.id} remaining={remaining} />
            </>
          ) : (
            <p className="rounded border p-2 text-gray-500" data-testid="candidate-limit">
              후보를 {MAX_CANDIDATES_PER_PERSON}곳 모두 올렸어요.
            </p>
          ))}
      </section>

      {/* 고르기 시작은 연 사람에게만, 후보 받기 단계에서만 보여요 (D5, D7) */}
      {/* 방식 바꾸기는 연 사람에게만, 후보 받기 단계에서만 보여요 (D5, S10) */}
      {me.is_host && isCollecting && (
        <MethodForm meetingId={meeting.id} currentMethod={meeting.method} />
      )}

      {me.is_host && isCollecting && (
        <DeadlineForm
          // 저장한 값이 바뀌면 입력칸을 새로 그려요.
          key={`${meeting.candidate_deadline}-${meeting.vote_duration_minutes}`}
          meetingId={meeting.id}
          method={meeting.method}
          deadline={toDeadlineInput(meeting.candidate_deadline)}
          duration={meeting.vote_duration_minutes}
        />
      )}

      {me.is_host && isCollecting && (
        <StartChoosingForm
          meetingId={meeting.id}
          candidateCount={candidates?.length ?? 0}
          method={meeting.method}
        />
      )}

      {/* 링크 복사는 연 사람에게만 보여요 (S2) */}
      {me.is_host && (
        <div className="flex flex-col gap-2 border-t pt-3">
          <p className="text-sm text-gray-500">
            아래 링크를 단톡방에 공유해 주세요.
          </p>
          <CopyLinkButton />
        </div>
      )}

      {/* 모임 삭제는 연 사람에게만, 어느 단계에서든 (D5, D14, S13) */}
      {me.is_host && <DeleteMeeting meetingId={meeting.id} />}
    </div>
  );
}
