-- 키스크린 확인용 예시 모임 5개를 넣어요. (마이그레이션이 아니라 예시 데이터라서 seed 폴더에 둬요)
-- 모임 이름이 모두 [예시]로 시작해요. 다시 실행하면 예시 모임만 지우고 새로 넣어요.
-- 지우기만 하려면 delete_examples.sql을 실행하세요.
--
-- 실행 전에 바꿀 것: 아래 v_email의 '여기에_내_이메일'을 로그인할 때 쓰는 이메일로 바꿔요.
-- 바꾼 파일은 저장하거나 GitHub에 올리지 마세요. SQL Editor에 붙여 넣은 뒤 거기서 바꾸면 돼요.

do $$
declare
  v_email text := '여기에_내_이메일';
  v_host uuid;
begin
  select id into v_host from auth.users where lower(email) = lower(v_email);
  if v_host is null then
    raise exception '이 이메일로 로그인한 계정이 없어요. v_email을 확인해 주세요.';
  end if;

  -- 예전에 넣은 예시 모임 지우기 (참가자·후보·투표는 함께 지워져요)
  delete from public.meetings
  where id in ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000005')
    and name like '[예시]%';

  -- 1. [예시] 새해 첫 모임
  insert into public.meetings (id, host_id, name, place, date_memo, method, status, vote_ends_at, created_at)
  values ('e0000000-0000-4000-8000-000000000001', v_host, '[예시] 새해 첫 모임', '합정역 근처', '1월 첫째 주', 'vote', 'collecting', null,
          now() - interval '1 minutes');
  insert into public.participants (id, meeting_id, name, is_host, created_at) values
    ('e1000000-0000-4000-8000-000000000101', 'e0000000-0000-4000-8000-000000000001', '나', true, now() - interval '59 minutes');

  -- 2. [예시] 팀 점심
  insert into public.meetings (id, host_id, name, place, date_memo, method, status, vote_ends_at, created_at)
  values ('e0000000-0000-4000-8000-000000000002', v_host, '[예시] 팀 점심', '강남역 근처', '12/23 12시', 'vote', 'collecting', null,
          now() - interval '2 minutes');
  insert into public.participants (id, meeting_id, name, is_host, created_at) values
    ('e1000000-0000-4000-8000-000000000201', 'e0000000-0000-4000-8000-000000000002', '나', true, now() - interval '59 minutes'),
    ('e1000000-0000-4000-8000-000000000202', 'e0000000-0000-4000-8000-000000000002', '민지', false, now() - interval '58 minutes'),
    ('e1000000-0000-4000-8000-000000000203', 'e0000000-0000-4000-8000-000000000002', '준호', false, now() - interval '57 minutes'),
    ('e1000000-0000-4000-8000-000000000204', 'e0000000-0000-4000-8000-000000000002', '서연', false, now() - interval '56 minutes'),
    ('e1000000-0000-4000-8000-000000000205', 'e0000000-0000-4000-8000-000000000002', '도윤', false, now() - interval '55 minutes');
  insert into public.candidates (id, meeting_id, participant_id, place_text, note, created_at) values
    ('e2000000-0000-4000-8000-000000000201', 'e0000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000201', 'https://map.example.com/place/gangnam-gukbap', null, now() - interval '39 minutes'),
    ('e2000000-0000-4000-8000-000000000202', 'e0000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000202', '성수 쌀국수', '매운 거 못 먹어요', now() - interval '38 minutes'),
    ('e2000000-0000-4000-8000-000000000203', 'e0000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000202', 'https://map.example.com/place/sushi', '예약 가능한 곳', now() - interval '37 minutes'),
    ('e2000000-0000-4000-8000-000000000204', 'e0000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000203', '역삼 화덕피자 앤 파스타 하우스 강남 신논현 직영 2호점 (지하 1층, 단체석 있음)', null, now() - interval '36 minutes'),
    ('e2000000-0000-4000-8000-000000000205', 'e0000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000204', '김치찌개 골목집', '2만 원 아래', now() - interval '35 minutes'),
    ('e2000000-0000-4000-8000-000000000206', 'e0000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000205', 'https://map.example.com/place/salad', null, now() - interval '34 minutes');

  -- 3. [예시] 금요일 저녁
  insert into public.meetings (id, host_id, name, place, date_memo, method, status, vote_ends_at, created_at)
  values ('e0000000-0000-4000-8000-000000000003', v_host, '[예시] 금요일 저녁', '을지로', '12/26 7시', 'vote', 'choosing', now() + interval '7 days',
          now() - interval '3 minutes');
  insert into public.participants (id, meeting_id, name, is_host, created_at) values
    ('e1000000-0000-4000-8000-000000000301', 'e0000000-0000-4000-8000-000000000003', '나', true, now() - interval '59 minutes'),
    ('e1000000-0000-4000-8000-000000000302', 'e0000000-0000-4000-8000-000000000003', '민지', false, now() - interval '58 minutes'),
    ('e1000000-0000-4000-8000-000000000303', 'e0000000-0000-4000-8000-000000000003', '준호', false, now() - interval '57 minutes'),
    ('e1000000-0000-4000-8000-000000000304', 'e0000000-0000-4000-8000-000000000003', '서연', false, now() - interval '56 minutes'),
    ('e1000000-0000-4000-8000-000000000305', 'e0000000-0000-4000-8000-000000000003', '도윤', false, now() - interval '55 minutes');
  insert into public.candidates (id, meeting_id, participant_id, place_text, note, created_at) values
    ('e2000000-0000-4000-8000-000000000301', 'e0000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000301', '을지로 노가리 골목', null, now() - interval '39 minutes'),
    ('e2000000-0000-4000-8000-000000000302', 'e0000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000302', 'https://map.example.com/place/euljiro-gopchang', '주차 가능', now() - interval '38 minutes'),
    ('e2000000-0000-4000-8000-000000000303', 'e0000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000303', '충무로 칼국수', '매운 거 못 먹어요', now() - interval '37 minutes'),
    ('e2000000-0000-4000-8000-000000000304', 'e0000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000304', 'https://map.example.com/place/wine-bar', null, now() - interval '36 minutes');
  insert into public.votes (meeting_id, participant_id, candidate_id) values
    ('e0000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000301', 'e2000000-0000-4000-8000-000000000302'),
    ('e0000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000302', 'e2000000-0000-4000-8000-000000000302'),
    ('e0000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000303', 'e2000000-0000-4000-8000-000000000303');

  -- 4. [예시] 동기 모임
  insert into public.meetings (id, host_id, name, place, date_memo, method, status, vote_ends_at, created_at)
  values ('e0000000-0000-4000-8000-000000000004', v_host, '[예시] 동기 모임', '홍대입구역 근처', null, 'vote', 'choosing', now() - interval '1 hour',
          now() - interval '4 minutes');
  insert into public.participants (id, meeting_id, name, is_host, created_at) values
    ('e1000000-0000-4000-8000-000000000401', 'e0000000-0000-4000-8000-000000000004', '나', true, now() - interval '59 minutes'),
    ('e1000000-0000-4000-8000-000000000402', 'e0000000-0000-4000-8000-000000000004', '민지', false, now() - interval '58 minutes'),
    ('e1000000-0000-4000-8000-000000000403', 'e0000000-0000-4000-8000-000000000004', '준호', false, now() - interval '57 minutes'),
    ('e1000000-0000-4000-8000-000000000404', 'e0000000-0000-4000-8000-000000000004', '서연', false, now() - interval '56 minutes'),
    ('e1000000-0000-4000-8000-000000000405', 'e0000000-0000-4000-8000-000000000004', '도윤', false, now() - interval '55 minutes');
  insert into public.candidates (id, meeting_id, participant_id, place_text, note, created_at) values
    ('e2000000-0000-4000-8000-000000000401', 'e0000000-0000-4000-8000-000000000004', 'e1000000-0000-4000-8000-000000000402', '연남동 타코', '고수 빼 주세요', now() - interval '39 minutes'),
    ('e2000000-0000-4000-8000-000000000402', 'e0000000-0000-4000-8000-000000000004', 'e1000000-0000-4000-8000-000000000403', 'https://map.example.com/place/hongdae-bbq', null, now() - interval '38 minutes'),
    ('e2000000-0000-4000-8000-000000000403', 'e0000000-0000-4000-8000-000000000004', 'e1000000-0000-4000-8000-000000000404', '상수 우동집', null, now() - interval '37 minutes');
  insert into public.votes (meeting_id, participant_id, candidate_id) values
    ('e0000000-0000-4000-8000-000000000004', 'e1000000-0000-4000-8000-000000000401', 'e2000000-0000-4000-8000-000000000401'),
    ('e0000000-0000-4000-8000-000000000004', 'e1000000-0000-4000-8000-000000000402', 'e2000000-0000-4000-8000-000000000401'),
    ('e0000000-0000-4000-8000-000000000004', 'e1000000-0000-4000-8000-000000000403', 'e2000000-0000-4000-8000-000000000402'),
    ('e0000000-0000-4000-8000-000000000004', 'e1000000-0000-4000-8000-000000000404', 'e2000000-0000-4000-8000-000000000402');

  -- 5. [예시] 생일 저녁
  insert into public.meetings (id, host_id, name, place, date_memo, method, status, vote_ends_at, created_at)
  values ('e0000000-0000-4000-8000-000000000005', v_host, '[예시] 생일 저녁', '종로3가', '12/28 6시 30분', 'random', 'done', null,
          now() - interval '5 minutes');
  insert into public.participants (id, meeting_id, name, is_host, created_at) values
    ('e1000000-0000-4000-8000-000000000501', 'e0000000-0000-4000-8000-000000000005', '나', true, now() - interval '59 minutes'),
    ('e1000000-0000-4000-8000-000000000502', 'e0000000-0000-4000-8000-000000000005', '민지', false, now() - interval '58 minutes'),
    ('e1000000-0000-4000-8000-000000000503', 'e0000000-0000-4000-8000-000000000005', '준호', false, now() - interval '57 minutes'),
    ('e1000000-0000-4000-8000-000000000504', 'e0000000-0000-4000-8000-000000000005', '서연', false, now() - interval '56 minutes');
  insert into public.candidates (id, meeting_id, participant_id, place_text, note, created_at) values
    ('e2000000-0000-4000-8000-000000000501', 'e0000000-0000-4000-8000-000000000005', 'e1000000-0000-4000-8000-000000000501', '익선동 한옥 다이닝', '예약 필요', now() - interval '39 minutes'),
    ('e2000000-0000-4000-8000-000000000502', 'e0000000-0000-4000-8000-000000000005', 'e1000000-0000-4000-8000-000000000502', 'https://map.example.com/place/jongno-jeon', null, now() - interval '38 minutes'),
    ('e2000000-0000-4000-8000-000000000503', 'e0000000-0000-4000-8000-000000000005', 'e1000000-0000-4000-8000-000000000503', '광장시장 육회', null, now() - interval '37 minutes'),
    ('e2000000-0000-4000-8000-000000000504', 'e0000000-0000-4000-8000-000000000005', 'e1000000-0000-4000-8000-000000000504', 'https://map.example.com/place/naengmyeon', '줄 설 수 있어요', now() - interval '36 minutes');
  -- 랜덤 뽑기 결과 (서연이 "뽑기"를 누른 것으로 해요)
  update public.meetings
  set result_candidate_id = 'e2000000-0000-4000-8000-000000000501', result_type = 'random',
      decided_at = now() - interval '10 minutes', drawn_by = 'e1000000-0000-4000-8000-000000000504'
  where id = 'e0000000-0000-4000-8000-000000000005';
end $$;

-- 확인: 5줄이 나오면 성공이에요.
select m.name, m.status, m.method,
       (select count(*) from public.participants p where p.meeting_id = m.id) as 참가자,
       (select count(*) from public.candidates c where c.meeting_id = m.id) as 후보,
       (select count(*) from public.votes v where v.meeting_id = m.id) as 투표
from public.meetings m
where m.name like '[예시]%'
order by m.created_at desc;
