"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type LoginState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; message: string };

// 이메일로 로그인 링크(매직 링크)를 보내요.
export async function sendMagicLink(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();

  if (!email || !email.includes("@")) {
    return { status: "error", message: "이메일 주소를 확인해 주세요." };
  }

  // 메일의 링크를 누르면 돌아올 주소예요. 지금 접속한 주소(내 컴퓨터 또는 Vercel)를 그대로 써요.
  const headerList = await headers();
  const origin =
    headerList.get("origin") ??
    `${headerList.get("x-forwarded-proto") ?? "http"}://${headerList.get("host")}`;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });

  if (error) {
    return {
      status: "error",
      message: `메일을 보내지 못했어요: ${error.message}`,
    };
  }

  return { status: "sent", email };
}
