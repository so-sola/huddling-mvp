-- S12. 공동 1등 중 한 곳을 뽑는다
-- 모임에 "뽑기 버튼을 누른 사람" 칸을 더해요. 투표로 바로 결정됐거나 아직 안 뽑았으면 비어 있어요.
--
-- 뽑기는 서버가 결과가 비어 있을 때만 한 번 저장해요. 다시 뽑기는 없어요 (D9, D13).
-- 권한: S2에서 meetings 표 전체에 service_role 권한을 줘서 새 칼럼에도 그대로 적용돼요.
-- 브라우저용 역할(anon, authenticated)에는 여전히 권한이 없어요.

alter table public.meetings
  add column drawn_by uuid references public.participants (id);
