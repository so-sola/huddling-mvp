-- S7. 연 사람이 고르기를 시작한다
-- 모임에 투표 마감 시각 칼럼을 더해요.
-- "고르기 시작"을 누를 때 서버가 (지금 + 고른 기간)을 넣어요. 후보 받기 중에는 비어 있어요.
--
-- 권한: S2에서 meetings 표 전체에 service_role 권한을 줘서 새 칼럼에도 그대로 적용돼요.
-- 브라우저용 역할(anon, authenticated)에는 여전히 권한이 없어요.

alter table public.meetings
  add column vote_ends_at timestamptz;
