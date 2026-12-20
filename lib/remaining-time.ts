// 마감까지 남은 시간을 쉬운 말로 바꿔요. 화면을 연 때를 기준으로 해요.
export function remainingLabel(isoString: string) {
  const minutes = Math.max(1, Math.ceil((new Date(isoString).getTime() - Date.now()) / 60000));
  if (minutes < 60) return `${minutes}분`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}시간`;
  return `${Math.floor(minutes / (60 * 24))}일`;
}
