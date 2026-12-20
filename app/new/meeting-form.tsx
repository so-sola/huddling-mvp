"use client";

import { useActionState } from "react";
import { createMeeting, type CreateMeetingState } from "./actions";
import { DEFAULT_MEETING_METHOD, MEETING_METHODS } from "@/lib/meeting-method";
import {
  DEFAULT_VOTE_DURATION_MINUTES,
  VOTE_DURATION_OPTIONS,
} from "@/lib/vote-rules";

const initialState: CreateMeetingState = {};

// 모임 만들기 입력칸이에요. 상태: 입력 / 필수 칸 빠짐 / 저장 중
export function MeetingForm() {
  const [state, formAction, pending] = useActionState(
    createMeeting,
    initialState,
  );
  const values = state.values;

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <label className="ui-label">
        모임 이름 *
        <input
          name="name"
          defaultValue={values?.name}
          maxLength={50}
          placeholder="모임모임"
          className="ui-input"
        />
      </label>
      <label className="ui-label">
        내 이름 *
        <input
          name="hostName"
          defaultValue={values?.hostName}
          maxLength={20}
          placeholder="민지"
          className="ui-input"
        />
      </label>
      <label className="ui-label">
        장소 *
        <input
          name="place"
          defaultValue={values?.place}
          maxLength={100}
          placeholder="강남역 근처"
          className="ui-input"
        />
      </label>
      <label className="ui-label">
        만나는 날짜 메모
        <input
          name="dateMemo"
          defaultValue={values?.dateMemo}
          maxLength={100}
          placeholder="12/19 7시"
          className="ui-input"
        />
      </label>
      <fieldset>
        <legend className="ui-name">고르는 방식</legend>
        <div className="ui-radio-row mt-2 py-2">
          {MEETING_METHODS.map((method) => (
            <label key={method.value} className="ui-radio">
              <input
                type="radio"
                name="method"
                value={method.value}
                defaultChecked={
                  (values?.method ?? DEFAULT_MEETING_METHOD) === method.value
                }
              />
              {method.label}
            </label>
          ))}
        </div>
        <p className="ui-caption mt-2">후보를 받는 동안에는 나중에 바꿀 수 있어요.</p>
      </fieldset>
      <label className="ui-label">
        후보는 언제까지 받을까요?
        <input
          type="datetime-local"
          name="deadline"
          defaultValue={values?.deadline}
          className="ui-input"
        />
        <span className="ui-caption">
          후보가 2곳 이상이면 이때 투표나 뽑기로 넘어가요.
        </span>
      </label>
      <label className="ui-label">
        투표는 언제 마감할까요?
        <select
          name="durationMinutes"
          defaultValue={values?.duration ?? DEFAULT_VOTE_DURATION_MINUTES}
          className="ui-input"
        >
          {VOTE_DURATION_OPTIONS.map((option) => (
            <option key={option.minutes} value={option.minutes}>
              시작하고 {option.label} 뒤
            </option>
          ))}
        </select>
      </label>
      {state.error && <p className="ui-error">{state.error}</p>}
      <div className="ui-bottom">
      <button
        type="submit"
        disabled={pending}
        className="ui-primary"
      >
        {pending ? "만드는 중…" : "모임 만들기"}
      </button>
      </div>
    </form>
  );
}
