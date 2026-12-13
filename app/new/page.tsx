import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { signOut } from "./actions";

// /new: 모임 만들기 화면이에요. S1에서는 로그인 확인용 빈 화면이에요.
// (모임 만들기 입력칸은 S2에서 만들어요.)
export default function NewMeetingPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">모임 열기</h1>
      {/* 로그인 정보(쿠키)는 요청 때 읽어야 해서 Suspense 안에 둬요. */}
      <Suspense fallback={<p className="text-sm">불러오는 중…</p>}>
        <SignedInBox />
      </Suspense>
    </main>
  );
}

async function SignedInBox() {
  const user = await getCurrentUser();

  // proxy.ts가 먼저 막지만, 한 번 더 확인해요.
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex flex-col gap-3 rounded border p-3 text-sm">
      <p>
        로그인한 이메일: <b data-testid="user-email">{user.email}</b>
      </p>
      <form action={signOut}>
        <button type="submit" className="rounded border px-3 py-2">
          로그아웃
        </button>
      </form>
    </div>
  );
}
