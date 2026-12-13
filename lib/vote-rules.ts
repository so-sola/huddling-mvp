// 고르기 시작과 투표 규칙 (decisions D7, D8)

// 고르기를 시작하려면 후보가 이만큼 있어야 해요.
export const MIN_CANDIDATES_TO_CHOOSE = 2;

// 투표 기간 선택지 (분). 숫자는 가정이에요.
export const VOTE_DURATION_OPTIONS = [
  { minutes: 10, label: "10분" },
  { minutes: 30, label: "30분" },
  { minutes: 60, label: "1시간" },
  { minutes: 180, label: "3시간" },
  { minutes: 1440, label: "24시간" },
] as const;

export const DEFAULT_VOTE_DURATION_MINUTES = 1440; // 기본 24시간

export function isAllowedVoteDuration(minutes: number) {
  return VOTE_DURATION_OPTIONS.some((option) => option.minutes === minutes);
}

// 마감 시각을 한국 시간으로 보여 줘요 (가정: 사용자는 한국에 있어요).
export function formatDeadline(isoString: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(isoString));
}

// 투표 마감 시각이 지났는지 봐요. 마감은 예약 실행 없이 화면을 열거나 투표할 때 시각을 비교해서 판단해요 (D8).
export function isVoteClosed(voteEndsAt: string | null) {
  if (!voteEndsAt) return false;
  return Date.now() >= new Date(voteEndsAt).getTime();
}
