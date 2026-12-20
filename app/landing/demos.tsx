"use client";

import { CloseIcon } from "../close-icon";
import { Phone } from "./phone";

// 목업 안의 화면은 실제 화면과 같은 부품(ui-*)으로 그려요. 아래 1/3은 잘리기 때문에
// 누르는 버튼과 결과는 위쪽 2/3 안에 둬요. 사람 이름과 가게 이름은 모두 예시예요.

function Face({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="10" fill="var(--friend-butter)" />
      <circle cx="8" cy="9" r="1.2" fill="var(--friend-eye)" />
      <circle cx="12" cy="9" r="1.2" fill="var(--friend-eye)" />
    </svg>
  );
}

function Icon({ d, size = 24 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const BACK = "M15 5l-7 7 7 7";
const LINK = "M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1";
const COPY = "M9 9h11v11H9zM5 15V6a2 2 0 0 1 2-2h9";
const CHECK = "M5 12l5 5 9-10";

// 화면 한 장이에요. 여러 장을 겹쳐 두고 켜진 것만 서서히 보여 줘요.
function Layer({ on, children }: { on: boolean; children: React.ReactNode }) {
  return <div className={on ? "lp-layer lp-on" : "lp-layer"}>{children}</div>;
}

// 새로 생기는 것은 높이가 자라면서 나타나서, 아래 것들이 부드럽게 밀려요.
function Grow({ on, children }: { on: boolean; children: React.ReactNode }) {
  return (
    <div className={on ? "lp-grow lp-on" : "lp-grow"}>
      <div>{children}</div>
    </div>
  );
}

function Gnb({ back }: { back?: boolean }) {
  return (
    <div className="ui-gnb">
      {back ? (
        <span className="ui-gnb-icon ui-gnb-back"><Icon d={BACK} /></span>
      ) : (
        <span className="ui-logo">moimoi</span>
      )}
      <span className="ui-gnb-icon ml-auto"><Face size={22} /></span>
    </div>
  );
}

// 모임 화면 위쪽 회색 영역
function Hero({ badge, name, me, lines, link, press }: {
  badge: string;
  name: string;
  me: string;
  lines: string[];
  link?: boolean;
  press?: boolean;
}) {
  return (
    <div className="ui-head ui-hero">
      <span className="ui-badge ui-status">{badge}</span>
      <div className="ui-row w-full">
        <div className="ui-title">{name}</div>
        <span className="ui-profile"><Face /><b>{me}</b></span>
        {link && <span className={press ? "ui-link-icon lp-press" : "ui-link-icon"}><Icon d={LINK} size={16} /></span>}
      </div>
      <div className="flex w-full flex-col gap-1">
        {lines.map((line) => (
          <p key={line} className="ui-sub">{line}</p>
        ))}
      </div>
    </div>
  );
}

function Field({ label, value, placeholder }: { label: string; value: string; placeholder: string }) {
  return (
    <div className="ui-label">
      {label}
      <div className="ui-input">
        {value ? <span className="lp-in">{value}</span> : <span className="ui-sub">{placeholder}</span>}
      </div>
    </div>
  );
}

// 1. 모임 열기: 빈 칸 → 입력 → "모임 만들기" → 생성 팝업 → 링크 복사 → 토스트
const OPEN_STEPS = [800, 900, 300, 1100, 300, 1600];

export function OpenDemo() {
  return (
    <Phone durations={OPEN_STEPS} still={5}>
      {(step) => (
        <>
          <Layer on={step <= 2}>
            <Gnb />
            <div className="ui-title">모임 열기</div>
            <div className="flex flex-col gap-3">
              <Field label="모임 이름 *" value={step ? "점심 고르기" : ""} placeholder="모임모임" />
              <Field label="내 이름 *" value={step ? "솔아" : ""} placeholder="민지" />
              <Field label="장소 *" value={step ? "강남역 근처" : ""} placeholder="강남역 근처" />
              <div className="ui-name">
                고르는 방식
                <div className="ui-radio-row mt-2">
                  <span className="ui-radio"><span className="lp-radio lp-radio-on" />투표</span>
                  <span className="ui-radio"><span className="lp-radio" />랜덤</span>
                </div>
              </div>
              <span className={step === 2 ? "ui-primary lp-press" : "ui-primary"}>모임 만들기</span>
            </div>
          </Layer>
          <Layer on={step >= 3}>
            <Gnb back />
            <Hero badge="후보 받기" name="점심 고르기" me="솔아" link lines={["강남역 근처 · 1명 · 투표", "후보 마감: 없음"]} />
            <div className="ui-section">현재 후보 0곳</div>
            <div className="ui-add-card">+ 후보 올리기 (0/3)</div>
          </Layer>
          {/* 딤, 팝업, 토스트는 화면 위에 따로 얹어서 제자리에서 나타나요 */}
          <div className={step >= 3 ? "lp-dim lp-on" : "lp-dim"} />
          <div className={step >= 3 ? "lp-popup lp-on" : "lp-popup"}>
            <div className="ui-title">모임이 생성되었어요</div>
            <p className="ui-sub">링크를 공유해 보세요</p>
            <span className={step === 4 ? "ui-icon-button lp-press" : "ui-icon-button"}><Icon d={COPY} /></span>
          </div>
          <div className={step === 5 ? "lp-toast lp-on" : "lp-toast"}><span>참여 링크가 복사되었어요</span></div>
        </>
      )}
    </Phone>
  );
}

// 2. 후보 올리기: 점선 카드 누르기 → 시트에서 가게 이름 입력 → "후보 올리기" → 목록에 올린 사람 이름과 함께 추가
const ADD_STEPS = [900, 300, 500, 800, 300, 2200];

function Candidate({ name, sub }: { name: string; sub: string }) {
  return (
    <div className="ui-pick">
      <div className="ui-pick-text">
        <p className="ui-name">{name}</p>
        <p className="ui-caption">{sub}</p>
      </div>
    </div>
  );
}

export function AddDemo() {
  return (
    <Phone durations={ADD_STEPS} still={5}>
      {(step) => {
        const added = step === 5;
        const sheet = step >= 2 && step <= 4;
        return (
          <>
            <Layer on>
              <Gnb />
              <Hero badge="후보 받기" name="점심 고르기" me="지우" lines={["강남역 근처 · 2명 · 투표", "후보 마감: 없음"]} />
              <div className="ui-stack">
                <div className="ui-section">현재 후보 {added ? 2 : 1}곳</div>
                <Candidate name="강남 국밥집" sub="솔아 PICK" />
                <Grow on={added}><Candidate name="성수 쌀국수" sub="지우 PICK" /></Grow>
                <div className={step === 1 ? "ui-add-card lp-press" : "ui-add-card"}>+ 후보 올리기 ({added ? 1 : 0}/3)</div>
              </div>
            </Layer>
            <div className={sheet ? "lp-dim lp-on" : "lp-dim"} />
            <div className={sheet ? "lp-sheet lp-on" : "lp-sheet"}>
              <div className="ui-row">
                <div className="ui-title">후보 올리기</div>
                <span className="ui-close"><CloseIcon /></span>
              </div>
              <p className="ui-sub"><b>강남역 근처</b> 기준으로 가고 싶은 곳을 올려 주세요.</p>
              <div className="flex flex-col gap-3">
                <p className="ui-caption">앞으로 3곳 더 올릴 수 있어요.</p>
                <Field label="가게 이름 *" value={step === 3 || step === 4 ? "성수 쌀국수" : ""} placeholder="강남 국밥집" />
                <Field label="지도 링크" value="" placeholder="지도 앱에서 복사한 링크를 붙여 넣어 주세요" />
                <Field label="조건·한마디" value="" placeholder="매운 거 못 먹어요" />
                <span className={step === 4 ? "ui-primary lp-press" : "ui-primary"}>후보 올리기</span>
              </div>
            </div>
          </>
        );
      }}
    </Phone>
  );
}

// 3. 고르기: 투표 화면 → 체크 누르기 → 득표수 +1 → 마감 뒤 결과("투표로 결정")
const VOTE_STEPS = [1000, 300, 1400, 2300];

const VOTE_LIST = [
  { name: "연남 화덕구이", sub: "규진 PICK · 웨이팅 있음", votes: 1 },
  { name: "합정 파스타", sub: "서연 PICK", votes: 1 },
  { name: "상수 곱창", sub: "지우 PICK · 2차 가능", votes: 0 },
];

export function VoteDemo() {
  return (
    <Phone durations={VOTE_STEPS} still={3}>
      {(step) => (
        <>
          <Layer on={step <= 2}>
            <Gnb />
            <Hero badge="투표 중" name="금요일 저녁" me="솔아" lines={["홍대 · 4명 · 투표", "투표 마감까지 3시간 남았어요"]} />
            <div className="ui-stack">
              <div className="ui-section">후보 3곳</div>
              {VOTE_LIST.map((item, index) => {
                const picked = index === 0 && step >= 2;
                const votes = item.votes + (picked ? 1 : 0);
                return (
                  <div key={item.name} className={picked ? "ui-pick ui-mine" : "ui-pick"}>
                    <div className="ui-pick-text">
                      {index === 0 && <Grow on={picked}><span className="ui-badge">현재 1등</span></Grow>}
                      <p className="ui-name">{item.name}</p>
                      <p className="ui-caption">{item.sub}</p>
                    </div>
                    <span className="ui-count"><b key={votes} className="lp-in inline-block">{votes}</b>표</span>
                    <span className={["ui-check", picked && "ui-check-on", index === 0 && step === 1 && "lp-press"].filter(Boolean).join(" ")}>
                      <Icon d={CHECK} size={20} />
                    </span>
                  </div>
                );
              })}
            </div>
          </Layer>
          <Layer on={step === 3}>
            <Gnb />
            <div className="ui-head mt-6">
              <span className="ui-badge ui-status">결과</span>
              <p className="ui-sub">금요일 저녁, 여기서 만나요</p>
              <p className="ui-display">연남 화덕구이</p>
            </div>
            <div className="ui-result">
              <p className="ui-section">12월 20일 (일) 오후 7:00</p>
              <div className="flex flex-col gap-1">
                <p>웨이팅 있음</p>
                <p className="ui-caption">투표로 결정 · 결과가 정해져서 모임이 잠겼어요.</p>
              </div>
              <span className="ui-map-button">지도 보기</span>
            </div>
          </Layer>
        </>
      )}
    </Phone>
  );
}
