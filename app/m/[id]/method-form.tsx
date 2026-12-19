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
      className="ui-card"
      data-testid="method-form"
    >
      <div className="ui-card-head">
        <span>고르는 방식</span>
        <span>연 사람만</span>
      </div>
      <div className="ui-card-body">
      {MEETING_METHODS.map((method) => (
        <label key={method.value} className="ui-radio">
          <input
            type="radio"
            name="method"
            value={method.value}
            defaultChecked={currentMethod === method.value}
          />
          <span>
            {method.label}
            <span className="ui-caption block">{method.hint}</span>
          </span>
        </label>
      ))}
      <button
        type="submit"
        disabled={pending}
        className="ui-chip ui-center"
        data-testid="method-save"
      >
        {pending ? "바꾸는 중…" : "방식 저장"}
      </button>
      <p className="ui-caption">고르기를 시작하면 방식을 바꿀 수 없어요.</p>
      {state.error && <p className="ui-error">{state.error}</p>}
      </div>
    </form>
  );
}
