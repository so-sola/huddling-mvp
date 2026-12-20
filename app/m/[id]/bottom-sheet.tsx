"use client";

import { useRef, type ReactNode } from "react";
import { CloseIcon } from "@/app/close-icon";

// 버튼을 누르면 화면 아래에서 올라오는 바텀시트예요.
// <dialog>를 써서 Esc로 닫기와 뒤 화면 잠금을 브라우저가 처리해요.
export function BottomSheet({
  title,
  triggerLabel,
  triggerClassName,
  triggerTestId,
  children,
}: {
  title: string;
  triggerLabel: string;
  triggerClassName: string;
  triggerTestId: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className={triggerClassName}
        aria-haspopup="dialog"
        data-testid={triggerTestId}
      >
        {triggerLabel}
      </button>
      <dialog
        ref={ref}
        className="ui-sheet"
        aria-label={title}
        // 어두운 바깥을 누르면 닫아요.
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="ui-sheet-body">
          <div className="ui-row">
            <h2 className="ui-title">{title}</h2>
            <button type="button" onClick={() => ref.current?.close()} className="ui-close" aria-label="닫기">
              <CloseIcon />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
