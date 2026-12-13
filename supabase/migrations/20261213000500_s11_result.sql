-- S11. 투표가 끝나고 결과가 정해진다
-- 모임에 결과 칸 세 개를 더해요. 결과가 정해지기 전에는 모두 비어 있어요.
-- - result_candidate_id: 최종 후보
-- - result_type: 정해진 방법 (vote = 투표로 결정, tie_draw = 공동 1등 중 뽑기, random = 랜덤)
-- - decided_at: 결과가 정해진 시각
--
-- 결과는 서버가 "아직 비어 있을 때만" 한 번 저장해요. 한 번 저장되면 바꾸는 기능은 없어요 (D13).
-- 권한: S2에서 meetings 표 전체에 service_role 권한을 줘서 새 칼럼에도 그대로 적용돼요.
-- 브라우저용 역할(anon, authenticated)에는 여전히 권한이 없어요.

alter table public.meetings
  add column result_candidate_id uuid references public.candidates (id),
  add column result_type text check (result_type in ('vote', 'tie_draw', 'random')),
  add column decided_at timestamptz;
