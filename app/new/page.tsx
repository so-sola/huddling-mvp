import { Header } from "../header";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { MeetingForm } from "./meeting-form";
import { TabBar } from "../tab-bar";

// /new: 모임 만들기 화면이에요. 로그인한 사람만 들어와요.
export default function NewMeetingPage() {
  return (
    <main className="ui-page ui-has-tabs">
      <Header />
      <h1 className="ui-title">모임 열기</h1>
      {/* 로그인 정보(쿠키)는 요청 때 읽어야 해서 Suspense 안에 둬요. */}
      <Suspense fallback={<p className="ui-sub">불러오는 중…</p>}>
        <SignedInContent />
      </Suspense>
      <div className="ui-tabdock">
        <TabBar current="/new" />
      </div>
    </main>
  );
}

async function SignedInContent() {
  const user = await getCurrentUser();

  // proxy.ts가 먼저 막지만, 한 번 더 확인해요.
  if (!user) {
    redirect("/login");
  }

  return <MeetingForm />;
}
