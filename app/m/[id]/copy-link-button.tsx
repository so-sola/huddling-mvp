"use client";

import { useState } from "react";

// 지금 보고 있는 모임 주소를 복사해요. 단톡방에 붙여 넣어 공유해요.
export function CopyLinkButton() {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [link, setLink] = useState("");

  async function handleCopy() {
    const url = window.location.href;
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
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={handleCopy}
        className="rounded bg-black px-3 py-2 text-white"
      >
        {status === "copied" ? "복사했어요" : "링크 복사"}
      </button>
      {status === "failed" && (
        <div className="flex flex-col gap-1 text-sm">
          <p className="text-red-600">
            자동 복사가 안 됐어요. 아래 주소를 직접 복사해 주세요.
          </p>
          <input
            readOnly
            value={link}
            onFocus={(event) => event.currentTarget.select()}
            className="rounded border px-3 py-2"
            data-testid="meeting-link"
          />
        </div>
      )}
    </div>
  );
}
