-- S5. 함께하는 사람이 후보를 올린다
-- 후보(candidates) 표를 만들어요.
--
-- 권한 원칙은 S2와 같아요.
-- - DB 읽기·쓰기는 Next.js 서버에서 서버 전용 비밀 키(service_role)로만 해요.
-- - RLS를 켜고 브라우저용(anon, authenticated) 정책과 권한은 주지 않아요.
-- - "참가자만 올리고 본다", "한 사람 최대 3곳", "후보 받기 단계에서만"은 서버 코드가 확인해요.

create table public.candidates (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id),
  participant_id uuid not null references public.participants (id), -- 올린 사람
  place_text text not null check (char_length(trim(place_text)) between 1 and 500), -- 지도 링크나 가게 이름 (공유 글도 가능)
  note text check (note is null or char_length(note) <= 100), -- 조건·한마디 (선택)
  created_at timestamptz not null default now()
);

create index candidates_meeting_id_idx on public.candidates (meeting_id);
create index candidates_participant_id_idx on public.candidates (participant_id);

-- RLS 켜기 (정책 없음 = 브라우저 접근 모두 막힘)
alter table public.candidates enable row level security;

-- 서버 전용 역할에만 권한을 줘요.
grant select, insert, update, delete on public.candidates to service_role;
