-- S9. 함께하는 사람이 투표한다
-- 투표(votes) 표를 만들어요.
--
-- 규칙
-- - 한 모임에서 한 사람은 한 표만 있어요. (meeting_id, participant_id)가 기본 키라서 두 줄이 생길 수 없어요.
-- - 다른 후보로 바꾸면 같은 줄의 candidate_id와 updated_at만 바뀌어요.
--
-- 권한 원칙은 S2와 같아요.
-- - DB 읽기·쓰기는 Next.js 서버에서 서버 전용 비밀 키(service_role)로만 해요.
-- - RLS를 켜고 브라우저용(anon, authenticated) 정책과 권한은 주지 않아요.
--   그래서 "누가 어디에 냈는지"는 브라우저에서 읽을 방법이 없어요. 서버도 화면에는 표 수와 내 선택만 보내요.

create table public.votes (
  meeting_id uuid not null references public.meetings (id),
  participant_id uuid not null references public.participants (id), -- 투표한 사람
  candidate_id uuid not null references public.candidates (id), -- 고른 후보
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (meeting_id, participant_id) -- 1인 1표
);

create index votes_candidate_id_idx on public.votes (candidate_id);

-- RLS 켜기 (정책 없음 = 브라우저 접근 모두 막힘)
alter table public.votes enable row level security;

-- 서버 전용 역할에만 권한을 줘요.
grant select, insert, update, delete on public.votes to service_role;
