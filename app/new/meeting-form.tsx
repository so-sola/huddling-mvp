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
    <form action={formAction} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        모임 이름 (필수)
        <input
          name="name"
          defaultValue={values?.name}
          maxLength={50}
          placeholder="금요일 저녁"
          className="rounded border px-3 py-2"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        내 이름 (필수, 모임 안에서 보이는 이름)
        <input
          name="hostName"
          defaultValue={values?.hostName}
          maxLength={20}
          placeholder="민지"
          className="rounded border px-3 py-2"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        장소 (필수)
        <input
          name="place"
          defaultValue={values?.place}
          maxLength={100}
          placeholder="강남역 근처"
          className="rounded border px-3 py-2"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        만나는 날짜 메모 (선택)
        <input
          name="dateMemo"
          defaultValue={values?.dateMemo}
          maxLength={100}
          placeholder="12/19 7시"
          className="rounded border px-3 py-2"
        />
      </label>
      <fieldset className="flex flex-col gap-1 text-sm">
        <legend>고르는 방식 (선택, 안 고르면 투표)</legend>
        {MEETING_METHODS.map((method) => (
          <label key={method.value} className="flex items-start gap-2">
            <input
              type="radio"
              name="method"
              value={method.value}
              defaultChecked={
                (values?.method ?? DEFAULT_MEETING_METHOD) === method.value
              }
              className="mt-1"
            />
            <span>
              {method.label}
              <span className="block text-xs text-gray-500">{method.hint}</span>
            </span>
          </label>
        ))}
        <span className="text-xs text-gray-500">
          후보를 받는 동안에는 나중에 바꿀 수 있어요.
        </span>
      </fieldset>
      <label className="flex flex-col gap-1 text-sm">
        후보 마감 시각 (선택, 한국 시간)
        <input
          type="datetime-local"
          name="deadline"
          defaultValue={values?.deadline}
          className="rounded border px-3 py-2"
        />
        <span className="text-xs text-gray-500">
          시각이 지나고 후보가 2곳 이상이면 고르기가 시작돼요. 비우면 직접 시작해요.
        </span>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        마감 때 시작하는 투표 기간 (투표 방식일 때)
        <select
          name="durationMinutes"
          defaultValue={values?.duration ?? DEFAULT_VOTE_DURATION_MINUTES}
          className="rounded border px-3 py-2"
        >
          {VOTE_DURATION_OPTIONS.map((option) => (
            <option key={option.minutes} value={option.minutes}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
      >
        {pending ? "만드는 중…" : "모임 만들기"}
      </button>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
