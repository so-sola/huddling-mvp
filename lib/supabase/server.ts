import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

// 서버(페이지, 서버 액션, 라우트 핸들러)에서 쓰는 Supabase 연결이에요.
// 요청마다 새로 만들어야 해서 함수로 감쌌어요.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // 페이지를 그리는 중에는 쿠키를 쓸 수 없어요.
            // 로그인 상태 새로 고침은 proxy.ts가 맡으니 여기서는 무시해요.
          }
        },
      },
    },
  );
}

// 지금 로그인한 사람을 돌려줘요. 로그인하지 않았으면 null이에요.
export async function getCurrentUser() {
  // 로그인 확인은 요청이 올 때만 해요. 미리 그리기(prerender) 중에는 여기서 멈춰요.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}
