import { Header } from "../header";
import { Suspense } from "react";
import { LoginForm } from "./login-form";
import { TabBar } from "../tab-bar";

// /login: 모임을 연 사람의 이메일 링크 로그인 화면이에요.
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="ui-page ui-has-tabs">
      <Header />
      <div className="ui-head ui-login-head">
        <h1 className="ui-title">로그인</h1>
        <p className="ui-sub">
          모임을 열려면 로그인이 필요해요. 비밀번호 없이 메일로 온 링크를
          누르면 돼요.
        </p>
      </div>
      {/* 주소의 ?error= 값은 요청 때 읽어야 해서 Suspense 안에 둬요. */}
      <Suspense fallback={<p className="ui-sub">불러오는 중…</p>}>
        <LoginFormWithError searchParams={searchParams} />
      </Suspense>
      <div className="ui-tabdock">
        <TabBar current="/login" />
      </div>
    </main>
  );
}

async function LoginFormWithError({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const { error } = await searchParams;
  return <LoginForm linkError={error === "link"} />;
}
