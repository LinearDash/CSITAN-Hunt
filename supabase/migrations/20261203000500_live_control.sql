-- Match process_scan's lock order: team rows, then the event.
create function public.advance_team(p_team uuid) returns void
language plpgsql security invoker as $$
declare
  v_team public.teams%rowtype;
  v_status text;
  v_total int;
begin
  select * into v_team from public.teams where id = p_team for update;
  if not found then raise exception 'Team not found'; end if;

  select status into v_status from public.events where id = v_team.event_id for share;
  if v_status <> 'live' then raise exception 'Only a live team can be advanced'; end if;
  if v_team.finished_at is not null then raise exception 'Team has already finished'; end if;

  select count(*) into v_total from public.route_steps
    where route_id = v_team.route_id;
  if v_team.current_step_index >= v_total then raise exception 'Team has no remaining steps'; end if;

  update public.teams
    set current_step_index = v_team.current_step_index + 1,
        finished_at = case when v_team.current_step_index + 1 = v_total then clock_timestamp() end
    where id = p_team;
end $$;

create function public.reset_team(p_team uuid) returns void
language plpgsql security invoker as $$
declare
  v_event uuid;
  v_status text;
begin
  select event_id into v_event from public.teams where id = p_team for update;
  if not found then raise exception 'Team not found'; end if;

  select status into v_status from public.events where id = v_event for share;
  if v_status <> 'live' then raise exception 'Only a live team can be reset'; end if;

  update public.teams set current_step_index = 0, finished_at = null where id = p_team;
  delete from public.scans where team_id = p_team;
end $$;

create function public.reset_event_progress(p_event uuid) returns void
language plpgsql security invoker as $$
declare
  v_status text;
begin
  perform from public.teams where event_id = p_event order by id for update;
  select status into v_status from public.events where id = p_event for update;
  if not found then raise exception 'Event not found'; end if;
  if v_status = 'draft' then raise exception 'A draft event has no progress to reset'; end if;

  update public.teams set current_step_index = 0, finished_at = null where event_id = p_event;
  delete from public.scans using public.teams
    where scans.team_id = teams.id and teams.event_id = p_event;

  update public.events set status = 'draft', started_at = null, ended_at = null where id = p_event;
end $$;

revoke all on function public.advance_team(uuid), public.reset_team(uuid),
  public.reset_event_progress(uuid) from public, anon;
grant execute on function public.advance_team(uuid), public.reset_team(uuid),
  public.reset_event_progress(uuid) to authenticated;

-- Keep the dashboard payload bounded while counting all flags.
create view public.team_scan_summary with (security_invoker = true) as
  select t.id as team_id, t.event_id, last_scan.scanned_at, flags.flagged_count
  from public.teams t
  left join lateral (
    select scanned_at from public.scans where team_id = t.id order by scanned_at desc limit 1
  ) last_scan on true
  cross join lateral (
    select count(*) as flagged_count from public.scans where team_id = t.id and flagged
  ) flags;

revoke all on public.team_scan_summary from public, anon;
grant select on public.team_scan_summary to authenticated;
