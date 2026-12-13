-- S2. 서버 전용 역할(service_role)에 표 사용 권한 주기
--
-- 이 프로젝트는 새 표를 만들어도 권한을 자동으로 주지 않아요.
-- Next.js 서버는 서버 전용 비밀 키(service_role)로 DB를 쓰니까 이 역할에만 권한을 줘요.
-- 브라우저용 역할(anon, authenticated)에는 권한을 주지 않아요. → 브라우저에서 직접 접근은 계속 막혀요.

grant select, insert, update, delete on public.meetings to service_role;
grant select, insert, update, delete on public.participants to service_role;
