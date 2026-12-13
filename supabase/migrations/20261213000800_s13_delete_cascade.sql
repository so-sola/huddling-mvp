-- S13. 연 사람이 모임을 지운다
-- 모임을 지우면 딸린 참가자·후보·투표가 함께 지워지게 해요.
-- 새 표나 칸은 없고, RLS와 권한은 그대로예요.
-- "연 사람만 지운다"는 서버 코드가 확인해요.

alter table public.participants
  drop constraint participants_meeting_id_fkey,
  add constraint participants_meeting_id_fkey
    foreign key (meeting_id) references public.meetings (id) on delete cascade;

alter table public.candidates
  drop constraint candidates_meeting_id_fkey,
  add constraint candidates_meeting_id_fkey
    foreign key (meeting_id) references public.meetings (id) on delete cascade;

alter table public.votes
  drop constraint votes_meeting_id_fkey,
  add constraint votes_meeting_id_fkey
    foreign key (meeting_id) references public.meetings (id) on delete cascade;
