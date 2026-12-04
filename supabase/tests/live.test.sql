\echo Checking live control guards and ended-event reset
set role authenticated;
select set_config('request.jwt.claim.sub', :'admin', false);
create temp table live_setup as
  select
    (select jsonb_agg(to_jsonb(c) order by id) from public.checkpoints c) as checkpoints,
    (select jsonb_agg(to_jsonb(r) order by id) from public.routes r) as routes,
    (select jsonb_agg(to_jsonb(rs) order by route_id, step_order) from public.route_steps rs) as steps,
    (select jsonb_agg(to_jsonb(t) - 'current_step_index' - 'finished_at' order by id) from public.teams t) as teams;

select set_config('test.team', id::text, false) from public.teams where username = 'team01';
do $$
declare
  team_id uuid := current_setting('test.team')::uuid;
  event_id uuid := current_setting('test.event')::uuid;
begin
  perform pg_temp.expect_error(format('select public.advance_team(%L)', team_id), 'Only a live team can be advanced');
  perform pg_temp.expect_error(format('select public.reset_team(%L)', team_id), 'Only a live team can be reset');
  perform public.reset_event_progress(event_id);
  assert (select status = 'draft' and started_at is null and ended_at is null from public.events where id = event_id);
  assert not exists (select from public.teams where current_step_index <> 0 or finished_at is not null);
  assert not exists (select from public.scans);
  perform pg_temp.expect_error(format('select public.advance_team(%L)', team_id), 'Only a live team can be advanced');
  perform pg_temp.expect_error(format('select public.reset_team(%L)', team_id), 'Only a live team can be reset');
  perform pg_temp.expect_error(format('select public.reset_event_progress(%L)', event_id), 'A draft event has no progress to reset');
end $$;

\echo Checking route assignments when starting an event
do $$
declare
  target_team uuid := current_setting('test.team')::uuid;
  target_event uuid := current_setting('test.event')::uuid;
  saved_route uuid;
begin
  select route_id into saved_route from public.teams where id = target_team;
  update public.teams set route_id = null where id = target_team;
  perform pg_temp.expect_error(format('select public.start_event(%L)', target_event), '1 team has no route');
  assert (select status = 'draft' and started_at is null from public.events where id = target_event);
  update public.teams set route_id = saved_route where id = target_team;

  perform public.start_event(target_event);
  perform pg_temp.expect_error(
    format('update public.teams set route_id = null where id = %L', target_team),
    'Team route assignments are locked once the event has started');
  assert not exists (select from public.teams where event_id = target_event and route_id is null);
end $$;

\echo Checking manual advance, finish, and team reset
do $$
declare
  team_id uuid := current_setting('test.team')::uuid;
begin
  for step in 1..4 loop
    perform public.advance_team(team_id);
    assert (select current_step_index = step and (finished_at is not null) = (step = 4)
            from public.teams where id = team_id);
  end loop;
  perform pg_temp.expect_error(format('select public.advance_team(%L)', team_id), 'Team has already finished');
  assert not exists (select from public.scans);
  perform public.reset_team(team_id);
end $$;

select set_config('request.jwt.claim.sub', :'team_one', false);
select pg_temp.expect_scan('token-a', 'accepted', 2);
select pg_temp.expect_scan('token-a', 'duplicate', 2);

\echo Checking non-admin live controls and dashboard summary
do $$
declare
  team_id uuid := current_setting('test.team')::uuid;
  event_id uuid := current_setting('test.event')::uuid;
begin
  perform pg_temp.expect_error(format('select public.advance_team(%L)', team_id), 'Team not found');
  perform pg_temp.expect_error(format('select public.reset_team(%L)', team_id), 'Team not found');
  perform pg_temp.expect_error(format('select public.reset_event_progress(%L)', event_id), 'Event not found');
  assert not exists (select from public.team_scan_summary);
end $$;

select set_config('request.jwt.claim.sub', :'admin', false);
do $$
declare
  target_team uuid := current_setting('test.team')::uuid;
  target_event uuid := current_setting('test.event')::uuid;
begin
  assert (select status = 'live' from public.events where id = target_event);
  assert (select current_step_index = 1 and finished_at is null from public.teams where id = target_team);
  assert (select count(*) = 2 from public.scans);
  assert (select flagged_count = 1 and scanned_at = (select max(scanned_at) from public.scans)
          from public.team_scan_summary where team_id = target_team);
  perform public.reset_team(target_team);
  assert not exists (select from public.scans);
  assert (select current_step_index = 0 and finished_at is null from public.teams where id = target_team);
end $$;

select set_config('request.jwt.claim.sub', :'team_one', false);
select pg_temp.expect_scan('token-a', 'accepted', 2);
select set_config('request.jwt.claim.sub', :'team_two', false);
select pg_temp.expect_scan('token-b', 'accepted', 2);

\echo Checking live-event reset preserves setup and permits restart
select set_config('request.jwt.claim.sub', :'admin', false);
select public.advance_team(current_setting('test.team')::uuid);
select public.advance_team(current_setting('test.team')::uuid);
select public.advance_team(current_setting('test.team')::uuid);
select public.reset_event_progress(:'event');
do $$
begin
  assert (select status = 'draft' and started_at is null and ended_at is null from public.events
          where id = current_setting('test.event')::uuid);
  assert not exists (select from public.teams where current_step_index <> 0 or finished_at is not null);
  assert not exists (select from public.scans);
  assert (select
    checkpoints = (select jsonb_agg(to_jsonb(c) order by id) from public.checkpoints c) and
    routes = (select jsonb_agg(to_jsonb(r) order by id) from public.routes r) and
    steps = (select jsonb_agg(to_jsonb(rs) order by route_id, step_order) from public.route_steps rs) and
    teams = (select jsonb_agg(to_jsonb(t) - 'current_step_index' - 'finished_at' order by id) from public.teams t)
    from live_setup);
  assert not has_function_privilege('anon', 'public.advance_team(uuid)', 'EXECUTE');
  assert not has_function_privilege('anon', 'public.reset_team(uuid)', 'EXECUTE');
  assert not has_function_privilege('anon', 'public.reset_event_progress(uuid)', 'EXECUTE');
end $$;
select public.start_event(:'event');
select set_config('request.jwt.claim.sub', :'team_one', false);
select pg_temp.expect_scan('token-a', 'accepted', 2);
