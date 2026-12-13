-- S2. 연 사람이 모임을 연다
-- 모임(meetings)과 참가자(participants) 표를 만들어요.
--
-- 권한 원칙 (docs/slices.md "모든 슬라이스에 공통인 것")
-- - 함께하는 사람은 로그인하지 않아서 Supabase가 누구인지 알 수 없어요.
-- - 그래서 DB 읽기·쓰기는 모두 Next.js 서버에서 서버 전용 비밀 키로만 해요.
-- - 표마다 RLS를 켜고 브라우저용(anon, authenticated) 정책은 만들지 않아요.
--   → 브라우저에서 공개 키로 직접 읽거나 쓰려고 하면 모두 막혀요.

-- 모임
create table public.meetings (
  id uuid primary key default gen_random_uuid(), -- 모임 링크(/m/[id])에 써요
  host_id uuid not null references auth.users (id), -- 모임을 연 사람 (서버가 로그인 정보에서 넣어요)
  name text not null check (char_length(trim(name)) between 1 and 50),
  place text not null check (char_length(trim(place)) between 1 and 100),
  date_memo text check (date_memo is null or char_length(date_memo) <= 100), -- 선택
  method text not null default 'vote' check (method in ('vote', 'random')), -- 기본은 투표 (PRD 지킬 것 1)
  status text not null default 'collecting' check (status in ('collecting', 'choosing', 'done')),
  created_at timestamptz not null default now()
);

create index meetings_host_id_idx on public.meetings (host_id);

-- 참가자 (연 사람도 참가자 한 명으로 함께 저장해요)
create table public.participants (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id),
  name text not null check (char_length(trim(name)) between 1 and 20),
  token_hash text, -- 함께하는 사람의 브라우저 토큰 해시 (S4에서 써요). 연 사람은 비워 둬요
  is_host boolean not null default false,
  created_at timestamptz not null default now(),
  unique (meeting_id, name) -- 한 모임 안에서 같은 이름은 쓸 수 없어요 (D3)
);

-- RLS 켜기 (정책 없음 = 브라우저 접근 모두 막힘, 서버 비밀 키만 통과)
alter table public.meetings enable row level security;
alter table public.participants enable row level security;
