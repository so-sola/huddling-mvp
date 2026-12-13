import Link from "next/link";

// 상태: 없는 모임 (잘못된 링크이거나, 연 사람이 지운 모임) (S2, S13)
export default function MeetingNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-3 p-6 text-sm">
      <h1 className="text-xl font-semibold" data-testid="meeting-not-found">
        없는 모임이에요
      </h1>
      <p className="text-gray-500">
        링크가 잘못됐거나 모임을 연 사람이 지웠어요.
      </p>
      <Link href="/" className="underline">
        첫 화면으로
      </Link>
    </main>
  );
}
