"use client";

import { useState } from "react";

// 지금 보고 있는 모임 주소를 복사해요. 단톡방에 붙여 넣어 공유해요.
export function CopyLinkButton({
  primary = false,
  label = "링크 복사",
}: {
  primary?: boolean; // 화면 아래에 붙는 주 버튼으로 보여 줘요
  label?: string;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [link, setLink] = useState("");

  async function handleCopy() {
    const url = window.location.origin + window.location.pathname;
    setLink(url);
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      // 브라우저가 복사를 막으면 주소를 보여 줘서 직접 복사하게 해요.
      setStatus("failed");
    }
  }

  return (
    <div className={primary ? "ui-bottom" : "ui-stack"}>
      <button
        type="button"
        onClick={handleCopy}
        className={primary ? "ui-primary" : "ui-chip ui-center"}
      >
        {status === "copied" ? "복사했어요" : label}
      </button>
      {status === "failed" && (
        <div className="ui-stack">
          <p className="ui-error">
            자동 복사가 안 됐어요. 아래 주소를 직접 복사해 주세요.
          </p>
          <input
            readOnly
            value={link}
            onFocus={(event) => event.currentTarget.select()}
            className="ui-input"
            data-testid="meeting-link"
          />
        </div>
      )}
    </div>
  );
}
