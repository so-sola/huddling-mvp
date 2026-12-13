"use client";

import { useActionState } from "react";
import { changeMethod, type ChangeMethodState } from "./actions";
import { MEETING_METHODS } from "@/lib/meeting-method";

const initialState: ChangeMethodState = {};

// 연 사람에게만, 후보 받기 단계에서만 보이는 "방식 바꾸기"예요 (D5, S10).
export function MethodForm({
  meetingId,
  currentMethod,
}: {
  meetingId: string;
  currentMethod: string;
}) {
  const [state, formAction, pending] = useActionState(
    changeMethod.bind(null, meetingId),
    initialState,
  );

  return (
    <form
      action={formAction}
      className="flex flex-col gap-2 rounded border p-3 text-sm"
      data-testid="method-form"
    >
      <p className="font-semibold">고르는 방식 바꾸기 (모임을 연 사람만 보여요)</p>
      {MEETING_METHODS.map((method) => (
        <label key={method.value} className="flex items-start gap-2">
          <input
            type="radio"
            name="method"
            value={method.value}
            defaultChecked={currentMethod === method.value}
            className="mt-1"
          />
          <span>
            {method.label}
            <span className="block text-xs text-gray-500">{method.hint}</span>
          </span>
        </label>
      ))}
      <button
        type="submit"
        disabled={pending}
        className="rounded border px-3 py-2 disabled:opacity-50"
        data-testid="method-save"
      >
        {pending ? "바꾸는 중…" : "방식 저장"}
      </button>
      <p className="text-xs text-gray-500">고르기를 시작하면 방식을 바꿀 수 없어요.</p>
      {state.error && <p className="text-red-600">{state.error}</p>}
    </form>
  );
}
