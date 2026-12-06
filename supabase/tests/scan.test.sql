\set ON_ERROR_STOP on

-- Fixed IDs for switching callers. Route and checkpoint IDs come from the fixture.
\set admin '00000000-0000-0000-0000-000000000001'
\set team_one '00000000-0000-0000-0000-000000000002'
\set team_two '00000000-0000-0000-0000-000000000003'
\set event '00000000-0000-0000-0000-000000000011'
\set other_event '00000000-0000-0000-0000-000000000012'

create function pg_temp.expect_error(command text, expected text) returns void
language plpgsql as $$
begin
  execute command;
  raise assert_failure using message = 'Expected error: ' || expected;
exception when raise_exception then
  assert sqlerrm = expected, format('Expected "%s", got "%s"', expected, sqlerrm);
end $$;

-- Comparing the whole response also checks that no names or tokens leak.
create function pg_temp.expect_scan(token text, result text, step int, finished boolean default false)
returns void language plpgsql as $$
declare
  actual jsonb := public.process_scan(token);
  expected jsonb := jsonb_build_object(
    'result', result, 'step_number', step, 'total_steps', 4, 'finished', finished
  );
begin
  assert actual is not distinct from expected, format('Expected %s, got %s', expected, actual);
end $$;

insert into auth.users (id) values (:'admin'), (:'team_one'), (:'team_two');
update public.profiles set is_admin = true where id = :'admin';
select set_config('test.event', :'event', false);

\echo Checking event readiness and lifecycle
set role authenticated;
select set_config('request.jwt.claim.sub', :'admin', false);
insert into public.events (id, name, finish_instruction)
  values (:'event', 'Hunt', 'Main hall'), (:'other_event', 'Other hunt', null);
do $$
declare
  event_id uuid := current_setting('test.event')::uuid;
  expected text[] := array[
    'The event must have exactly one final checkpoint',
    'The event has no routes',
    'The event has no teams'
  ];
begin
  assert public.event_problems(event_id) = expected;
  perform pg_temp.expect_error(
    format('select public.start_event(%L)', event_id), array_to_string(expected, '; '));
  perform pg_temp.expect_error(
    format('select public.end_event(%L)', event_id), 'Only a live event can be ended');
  perform pg_temp.expect_error('select public.process_scan(''token-a'')', 'not a team');
  perform pg_temp.expect_error('select public.my_status()', 'not a team');
end $$;

insert into public.checkpoints (event_id, name, scan_token, hint_text, hint_photo_url, is_final) values
  (:'event', 'A', 'token-a', 'Hint A', 'https://example.test/a.jpg', false),
  (:'event', 'B', 'token-b', 'Hint B', null, false),
  (:'event', 'C', 'token-c', 'Hint C', null, false),
  (:'event', 'F', 'token-f', 'Hint F', null, true),
  (:'other_event', 'Foreign checkpoint', 'token-foreign', 'Foreign hint', null, true);
insert into public.routes (event_id, name) values (:'event', 'ABC'), (:'event', 'BAC');
insert into public.teams (event_id, user_id, username, display_name) values
  (:'event', :'team_one', 'team01', 'Team One'),
  (:'event', :'team_two', 'team02', 'Team Two');

do $$
declare
  event_id uuid := current_setting('test.event')::uuid;
  expected text[] := array[
    'Every route must contain every checkpoint with the final checkpoint last',
    '2 teams have no route'
  ];
begin
  assert public.event_problems(event_id) = expected;
  perform pg_temp.expect_error(
    format('select public.start_event(%L)', event_id), array_to_string(expected, '; '));
end $$;

select set_config('request.jwt.claim.sub', :'team_one', false);
do $$
begin
  assert public.my_status() is not distinct from
    '{"team_name":"Team One","event_status":"draft","finish_instruction":"Main hall",
      "total_steps":0,"step_number":0,"finished":false,"hint_text":null,"hint_photo_url":null}'::jsonb;
end $$;

select set_config('request.jwt.claim.sub', :'admin', false);
insert into public.route_steps (route_id, checkpoint_id, step_order)
  select r.id, c.id, strpos(r.name || 'F', c.name) - 1
    from public.routes r join public.checkpoints c on r.event_id = c.event_id
    where r.event_id = :'event';
select public.assign_routes_evenly(:'event');
do $$
begin
  assert public.event_problems(current_setting('test.event')::uuid) = array[]::text[];
end $$;

-- Give each team a fixed route for the scan expectations below.
update public.teams t set route_id = r.id
  from public.routes r
  where r.event_id = t.event_id and
    r.name = case t.username when 'team01' then 'ABC' when 'team02' then 'BAC' end;

-- All checkpoints are present, but the final step is out of place.
update public.route_steps rs set step_order = 3 - rs.step_order
  from public.routes r where r.id = rs.route_id and r.name = 'ABC';
do $$
declare
  event_id uuid := current_setting('test.event')::uuid;
  problem text := 'Every route must contain every checkpoint with the final checkpoint last';
begin
  assert public.event_problems(event_id) = array[problem];
  perform pg_temp.expect_error(format('select public.start_event(%L)', event_id), problem);
end $$;
update public.route_steps rs set step_order = 3 - rs.step_order
  from public.routes r where r.id = rs.route_id and r.name = 'ABC';

select set_config('request.jwt.claim.sub', :'team_one', false);
do $$
begin
  perform pg_temp.expect_error(
    format('select public.start_event(%L)', current_setting('test.event')), 'Event not found');
  perform pg_temp.expect_scan('token-a', 'not_live', 1);
  assert public.my_status() is not distinct from
    '{"team_name":"Team One","event_status":"draft","finish_instruction":"Main hall",
      "total_steps":4,"step_number":1,"finished":false,"hint_text":null,"hint_photo_url":null}'::jsonb;
end $$;
select set_config('request.jwt.claim.sub', :'admin', false);
do $$
begin
  assert (select status = 'draft' and started_at is null from public.events
          where id = current_setting('test.event')::uuid);
  assert not exists (select from public.scans);
  assert public.event_problems(current_setting('test.event')::uuid) = array[]::text[];
end $$;
-- Colliding full sequences block start and name both routes.
update public.route_steps rs set step_order = case rs.step_order when 0 then 1 when 1 then 0 else rs.step_order end
  from public.routes r where r.id = rs.route_id and r.name = 'BAC';
do $$
declare
  event_id uuid := current_setting('test.event')::uuid;
  problem text := 'Routes ABC, BAC have identical checkpoint order';
begin
  assert public.event_problems(event_id) = array[problem];
  perform pg_temp.expect_error(format('select public.start_event(%L)', event_id), problem);
  assert (select status = 'draft' from public.events where id = event_id);
end $$;
update public.route_steps rs set step_order = case rs.step_order when 0 then 1 when 1 then 0 else rs.step_order end
  from public.routes r where r.id = rs.route_id and r.name = 'BAC';

select public.start_event(:'event');
do $$
begin
  assert (select status = 'live' and started_at is not null from public.events
          where id = current_setting('test.event')::uuid);
  perform pg_temp.expect_error(
    format('select public.start_event(%L)', current_setting('test.event')),
    'Only a draft event can be started');
end $$;

\echo Checking scan order, privacy, flags and progress
select set_config('request.jwt.claim.sub', :'team_one', false);
do $$
begin
  perform pg_temp.expect_error(
    format('select public.end_event(%L)', current_setting('test.event')),
    'Only a live event can be ended');
  assert not exists (select from public.checkpoints);
  assert not exists (select from public.teams);
  assert public.my_status() is not distinct from
    '{"team_name":"Team One","event_status":"live","finish_instruction":"Main hall",
      "total_steps":4,"step_number":1,"finished":false,
      "hint_text":"Hint A","hint_photo_url":"https://example.test/a.jpg"}'::jsonb;
  perform pg_temp.expect_scan('token-c', 'wrong_order', 1);
end $$;
select set_config('request.jwt.claim.sub', :'admin', false);
do $$
begin
  assert (select status = 'live' and ended_at is null from public.events
          where id = current_setting('test.event')::uuid);
  assert (select current_step_index = 0 from public.teams where username = 'team01');
  assert (select status = 'wrong_order' and not flagged from public.scans);
end $$;

select set_config('request.jwt.claim.sub', :'team_one', false);
do $$
begin
  -- All calls share a transaction, so scan timestamps must use the wall clock.
  perform pg_temp.expect_scan('invalid-token', 'unknown', 1);
  perform pg_temp.expect_scan('token-foreign', 'unknown', 1);
  perform pg_temp.expect_scan('token-a', 'accepted', 2);
  assert public.my_status() is not distinct from
    '{"team_name":"Team One","event_status":"live","finish_instruction":"Main hall",
      "total_steps":4,"step_number":2,"finished":false,"hint_text":"Hint B","hint_photo_url":null}'::jsonb;
  perform pg_temp.expect_scan('token-a', 'duplicate', 2);
end $$;
select set_config('request.jwt.claim.sub', :'admin', false);
do $$
begin
  assert (select current_step_index = 1 from public.teams where username = 'team01');
  assert (select count(*) = 0
          from public.scans where status = 'unknown');
  assert (select count(*) = 1 and bool_and(flagged)
          from public.scans where status = 'accepted');
  assert (select count(*) = 0 from public.scans where status = 'duplicate');
  assert (select count(distinct scanned_at) = 2 from public.scans);
end $$;

-- Age the preceding scans so the next accepted scan falls outside the interval.
reset role;
update public.scans set scanned_at = scanned_at - interval '2 minutes';
set role authenticated;
select set_config('request.jwt.claim.sub', :'team_one', false);
do $$
begin
  perform pg_temp.expect_scan('token-b', 'accepted', 3);
  perform pg_temp.expect_scan('token-c', 'accepted', 4);
  perform pg_temp.expect_scan('token-f', 'accepted', 4, true);
  perform pg_temp.expect_scan('token-f', 'finished', 4, true);
  assert public.my_status() is not distinct from
    '{"team_name":"Team One","event_status":"live","finish_instruction":"Main hall",
      "total_steps":4,"step_number":4,"finished":true,"hint_text":null,"hint_photo_url":null}'::jsonb;
end $$;
select set_config('request.jwt.claim.sub', :'admin', false);
do $$
begin
  assert (select current_step_index = 4 and finished_at is not null
          from public.teams where username = 'team01');
  assert (select s.status = 'accepted' and not s.flagged
          from public.scans s join public.checkpoints c on c.id = s.checkpoint_id
          where c.scan_token = 'token-b');
  assert (select count(*) = 5 from public.scans);
end $$;

select set_config('request.jwt.claim.sub', :'team_two', false);
do $$
begin
  perform pg_temp.expect_scan('token-a', 'wrong_order', 1);
  perform pg_temp.expect_scan('token-b', 'accepted', 2);
  assert public.my_status()->>'hint_text' = 'Hint A';
end $$;
select set_config('request.jwt.claim.sub', :'admin', false);
select public.end_event(:'event');
do $$
begin
  assert (select status = 'ended' and ended_at >= started_at from public.events
          where id = current_setting('test.event')::uuid);
  perform pg_temp.expect_error(
    format('select public.end_event(%L)', current_setting('test.event')),
    'Only a live event can be ended');
end $$;
select set_config('request.jwt.claim.sub', :'team_two', false);
do $$
begin
  perform pg_temp.expect_scan('token-a', 'not_live', 2);
  assert public.my_status() is not distinct from
    '{"team_name":"Team Two","event_status":"ended","finish_instruction":"Main hall",
      "total_steps":4,"step_number":2,"finished":false,"hint_text":null,"hint_photo_url":null}'::jsonb;
end $$;
reset role;
do $$
begin
  assert (select count(*) = 7 from public.scans);
  assert not has_function_privilege('anon', 'public.my_status()', 'EXECUTE');
  assert not has_function_privilege('anon', 'public.process_scan(text)', 'EXECUTE');
  assert not has_function_privilege('anon', 'public.event_problems(uuid)', 'EXECUTE');
  assert not has_function_privilege('anon', 'public.start_event(uuid)', 'EXECUTE');
  assert not has_function_privilege('anon', 'public.end_event(uuid)', 'EXECUTE');
end $$;
