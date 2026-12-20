"use client";

import { useEffect, useState } from "react";

// 모임 이름 옆의 링크 복사 아이콘이에요. 연 사람에게만 보여요 (S2).
export function CopyLinkIcon() {
  const [copied, setCopied] = useState(false);

  // 토스트는 잠깐 보였다가 사라져요.
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    const url = window.location.origin + window.location.pathname;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // 브라우저가 복사를 막으면 주소를 창에 띄워서 직접 복사하게 해요.
      window.prompt("자동 복사가 안 됐어요. 아래 주소를 직접 복사해 주세요.", url);
    }
  }

  return (
    <>
      <button type="button" onClick={handleCopy} className="ui-link-icon" aria-label="참여 링크 복사" data-testid="copy-link-button">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" />
          <path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
        </svg>
      </button>
      <span className="ui-toast" role="status">
        {copied && <span>참여 링크가 복사되었어요</span>}
      </span>
    </>
  );
}
