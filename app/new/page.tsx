import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { signOut } from "./actions";
import { MeetingForm } from "./meeting-form";

// /new: 모임 만들기 화면이에요. 로그인한 사람만 들어와요.
export default function NewMeetingPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">모임 열기</h1>
      {/* 로그인 정보(쿠키)는 요청 때 읽어야 해서 Suspense 안에 둬요. */}
      <Suspense fallback={<p className="text-sm">불러오는 중…</p>}>
        <SignedInContent />
      </Suspense>
    </main>
  );
}

async function SignedInContent() {
  const user = await getCurrentUser();

  // proxy.ts가 먼저 막지만, 한 번 더 확인해요.
  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <MeetingForm />
      {/* 연 모임 다시 찾기 (S3) */}
      <Link href="/my" className="text-sm underline" data-testid="my-meetings-link">
        내가 연 모임 보기
      </Link>
      <div className="flex items-center justify-between gap-3 border-t pt-3 text-sm">
        <p>
          로그인: <b data-testid="user-email">{user.email}</b>
        </p>
        <form action={signOut}>
          <button type="submit" className="rounded border px-3 py-1">
            로그아웃
          </button>
        </form>
      </div>
    </>
  );
}
