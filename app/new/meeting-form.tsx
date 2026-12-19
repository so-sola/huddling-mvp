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
        모임 이름 (필수)
        <input
          name="name"
          defaultValue={values?.name}
          maxLength={50}
          placeholder="금요일 저녁"
          className="ui-input"
        />
      </label>
      <label className="ui-label">
        내 이름 (필수, 모임 안에서 보이는 이름)
        <input
          name="hostName"
          defaultValue={values?.hostName}
          maxLength={20}
          placeholder="민지"
          className="ui-input"
        />
      </label>
      <label className="ui-label">
        장소 (필수)
        <input
          name="place"
          defaultValue={values?.place}
          maxLength={100}
          placeholder="강남역 근처"
          className="ui-input"
        />
      </label>
      <label className="ui-label">
        만나는 날짜 메모 (선택)
        <input
          name="dateMemo"
          defaultValue={values?.dateMemo}
          maxLength={100}
          placeholder="12/19 7시"
          className="ui-input"
        />
      </label>
      <fieldset className="ui-stack">
        <legend className="ui-section mb-2">고르는 방식 (선택, 안 고르면 투표)</legend>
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
            <span>
              {method.label}
              <span className="ui-caption block">{method.hint}</span>
            </span>
          </label>
        ))}
        <span className="ui-caption">
          후보를 받는 동안에는 나중에 바꿀 수 있어요.
        </span>
      </fieldset>
      <label className="ui-label">
        후보 마감 시각 (선택, 한국 시간)
        <input
          type="datetime-local"
          name="deadline"
          defaultValue={values?.deadline}
          className="ui-input"
        />
        <span className="ui-caption">
          시각이 지나고 후보가 2곳 이상이면 고르기가 시작돼요. 비우면 직접 시작해요.
        </span>
      </label>
      <label className="ui-label">
        마감 때 시작하는 투표 기간 (투표 방식일 때)
        <select
          name="durationMinutes"
          defaultValue={values?.duration ?? DEFAULT_VOTE_DURATION_MINUTES}
          className="ui-input"
        >
          {VOTE_DURATION_OPTIONS.map((option) => (
            <option key={option.minutes} value={option.minutes}>
              {option.label}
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
