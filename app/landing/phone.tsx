"use client";

import { useEffect, useRef, useState } from "react";

// 아이폰 테두리 안에서 화면을 작게 보여 주는 목업이에요. 그림이라서 누를 수 없고, 화면 읽기 프로그램도 읽지 않아요.
// 장면(step)은 화면에 보일 때만 차례로 넘어가요. "움직임 줄이기"를 켠 사람에게는 멈춘 장면 하나만 보여 줘요.
export function Phone({
  durations,
  still,
  children,
}: {
  durations: number[]; // 장면마다 머무는 시간(ms). 다 더하면 한 바퀴예요.
  still: number; // 멈춰 있을 때 보여 줄 장면
  children: (step: number) => React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(still);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let seen = false;
    const update = () => {
      const play = seen && !reduced.matches;
      setVisible(play);
      // 다시 보일 때는 처음부터, 안 보일 때는 멈춘 장면으로 둬요.
      setStep(play ? 0 : still);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        seen = entry.isIntersecting;
        update();
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    reduced.addEventListener("change", update);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", update);
    };
  }, [still]);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(
      () => setStep((current) => (current + 1) % durations.length),
      durations[step],
    );
    return () => clearTimeout(timer);
  }, [visible, step, durations]);

  return (
    <div ref={ref} className="lp-phone" aria-hidden="true" inert data-step={step}>
      <div className="lp-screen">
        <div className="ui-page lp-app">
          {/* 아이폰 상태 표시줄 자리(47px)예요. 시각, 통신·와이파이·배터리 그림만 있어요. */}
          <div className="lp-status">
            <span>9:41</span>
            <span className="lp-status-icons">
              {/* 통신 세기 · 와이파이 · 배터리 */}
              <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
                <rect x="0" y="8" width="3" height="4" rx="1" />
                <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
                <rect x="10" y="3" width="3" height="9" rx="1" />
                <rect x="15" y="0" width="3" height="12" rx="1" />
              </svg>
              <svg width="17" height="12" viewBox="-0.5 0 17 12" fill="currentColor">
                <path d="M-0.2 3.68A11.4 11.4 0 0 1 16.2 3.68L14.4 5.42A8.9 8.9 0 0 0 1.6 5.42ZM2.6 6.39A7.5 7.5 0 0 1 13.4 6.39L11.6 8.13A5 5 0 0 0 4.4 8.13ZM8 11.6L5.41 9.1A3.6 3.6 0 0 1 10.59 9.1Z" />
              </svg>
              <svg width="26" height="12" viewBox="0 0 26 12" fill="currentColor">
                <rect x="0.5" y="0.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" opacity="0.4" />
                <rect x="2" y="2" width="19" height="8" rx="1.5" />
                <rect x="24" y="4" width="2" height="4" rx="1" />
              </svg>
            </span>
          </div>
          {children(step)}
        </div>
        <span className="lp-island" />
      </div>
    </div>
  );
}
