"use client";

import { useEffect, useRef, useState } from "react";
import { CloseIcon } from "@/app/close-icon";

// 모임을 막 만든 연 사람에게 한 번 보여 주는 팝업이에요. 아이콘을 누르면 참여 링크를 복사해요.
export function CreatedDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [link, setLink] = useState("");

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  // 토스트는 잠깐 보였다가 사라져요.
  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleCopy() {
    // 주소 뒤의 ?created=1 은 빼고 복사해요.
    const url = window.location.origin + window.location.pathname;
    setLink(url);
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <dialog
      ref={ref}
      className="ui-popup"
      aria-label="모임이 생성되었어요"
      // 닫으면 주소에서 표시를 지워서 새로고침해도 다시 뜨지 않게 해요.
      onClose={() => window.history.replaceState(null, "", window.location.pathname)}
      data-testid="created-dialog"
    >
      <div className="ui-popup-body">
        <button type="button" onClick={() => ref.current?.close()} className="ui-close ui-popup-close" aria-label="닫기">
          <CloseIcon />
        </button>
        <h2 className="ui-title">모임이 생성되었어요</h2>
        <p className="ui-sub">링크를 공유해 보세요</p>
        <button
          type="button"
          onClick={handleCopy}
          className="ui-icon-button"
          aria-label="참여 링크 복사"
          data-testid="created-copy"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15V6a2 2 0 0 1 2-2h9" />
          </svg>
        </button>
        {status === "failed" && (
          <>
            <p className="ui-error">자동 복사가 안 됐어요. 아래 주소를 직접 복사해 주세요.</p>
            <input readOnly value={link} onFocus={(event) => event.currentTarget.select()} className="ui-input" />
          </>
        )}
      </div>
      <p className="ui-toast" role="status">
        {status === "copied" && <span>참여 링크가 복사되었어요</span>}
      </p>
    </dialog>
  );
}
