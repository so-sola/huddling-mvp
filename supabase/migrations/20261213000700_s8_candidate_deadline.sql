-- S8. 후보 마감 시각이 지나 고르기가 시작된다
-- 모임(meetings)에 칸 세 개를 더해요. 새 표는 없어요.
-- 권한은 기존과 같아요: RLS는 켜져 있고, 서버(service_role)만 읽고 써요.
-- "마감 시각과 투표 기간은 연 사람만 바꾼다"는 서버 코드가 확인해요.

alter table public.meetings
  add column candidate_deadline timestamptz,            -- 후보 마감 시각 (선택)
  add column vote_duration_minutes integer not null default 1440
    check (vote_duration_minutes in (10, 30, 60, 180, 1440)), -- 자동 시작 때 쓰는 투표 기간(분)
  add column deadline_dropped boolean not null default false; -- 후보가 부족해 마감이 없어졌는지
