// 고르는 방식 (PRD 핵심 흐름 1, 지킬 것 1, decisions D4·D10)
export const MEETING_METHODS = [
  { value: "vote", label: "투표", hint: "모두 한 표씩 내고 표가 가장 많은 곳으로 정해요." },
  { value: "random", label: "랜덤", hint: "누구나 \"뽑기\"를 누르면 후보 중 한 곳을 서비스가 뽑아요. 다시 뽑기는 없어요." },
] as const;

export type MeetingMethod = (typeof MEETING_METHODS)[number]["value"];

// 방식을 고르지 않으면 투표예요 (PRD 지킬 것 1).
export const DEFAULT_MEETING_METHOD: MeetingMethod = "vote";

export function isMeetingMethod(value: string): value is MeetingMethod {
  return MEETING_METHODS.some((method) => method.value === value);
}

export function methodLabel(value: string) {
  return MEETING_METHODS.find((method) => method.value === value)?.label ?? value;
}
