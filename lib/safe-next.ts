// 로그인 후 돌아갈 주소(next)를 안전하게 거르는 함수예요.
// 이 사이트 안의 길("/m/abc")만 허용하고, 다른 사이트로 가는 값은 기본값으로 바꿔요.
export function safeNextPath(value: unknown, fallback = "/new"): string {
  if (typeof value !== "string") return fallback;
  if (value.length === 0 || value.length > 200) return fallback;
  // "/"로 시작해야 하고, "//"(다른 사이트)나 "\"가 들어가면 안 돼요.
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  // 줄바꿈 같은 제어 문자도 막아요.
  if (/[\u0000-\u001f]/.test(value)) return fallback;
  return value;
}
