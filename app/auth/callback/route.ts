import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// 메일의 로그인 링크를 누르면 이 주소로 돌아와요.
// 로그인을 마무리하고 /new로 보내요. 실패하면 /login에 안내를 보여 줘요.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();

  // 기본 메일 양식: ?code=... (링크를 요청한 같은 브라우저에서 열어야 해요)
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}/new`);
    }
  }

  // 메일 양식을 바꾼 경우: ?token_hash=...&type=email (다른 브라우저에서 열어도 돼요)
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      return NextResponse.redirect(`${origin}/new`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=link`);
}
