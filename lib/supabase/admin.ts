import { createClient } from "@supabase/supabase-js";

// 서버 전용 DB 연결이에요. 서버 전용 비밀 키를 써서 RLS를 통과해요.
// 그래서 권한 확인(로그인했는지, 연 사람인지 등)은 이 연결을 쓰는 서버 코드가 직접 해야 해요.
// 브라우저 코드("use client")에서는 절대 불러오지 마세요.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error(
      ".env.local에 NEXT_PUBLIC_SUPABASE_URL과 SUPABASE_SECRET_KEY가 있어야 해요.",
    );
  }

  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
