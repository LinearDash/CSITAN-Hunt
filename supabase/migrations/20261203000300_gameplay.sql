-- Milestone 4: admins control the event and teams play through two RPCs.

-- Admin-only RLS applies to these security invoker functions.
create function public.event_problems(p_event uuid) returns text[]
language plpgsql stable security invoker as $$
declare
  v_problems text[] := '{}';
  v_checkpoint_count int;
  v_final_count int;
  v_team_count int;
  v_unassigned_count int;
begin
  if not exists (select from public.events where id = p_event) then
    raise exception 'Event not found';
  end if;

  select count(*), count(*) filter (where is_final)
    into v_checkpoint_count, v_final_count
    from public.checkpoints where event_id = p_event;
  if v_final_count <> 1 then
    v_problems := array_append(v_problems, 'The event must have exactly one final checkpoint');
  end if;

  if not exists (select from public.routes where event_id = p_event) then
    v_problems := array_append(v_problems, 'The event has no routes');
  end if;

  -- Route steps use contiguous zero-based indexes. The checkpoint key
  -- prevents repeats, so the count and these checks ensure full coverage.
  if exists (
    select from public.routes r
    left join public.route_steps rs on rs.route_id = r.id
    left join public.checkpoints c on c.id = rs.checkpoint_id
    where r.event_id = p_event
    group by r.id
    having count(rs.checkpoint_id) <> v_checkpoint_count
       or count(distinct rs.step_order) <> v_checkpoint_count
       or bool_or(c.event_id <> p_event or rs.step_order >= v_checkpoint_count
                  or (c.is_final and rs.step_order <> v_checkpoint_count - 1))
  ) then
    v_problems := array_append(v_problems, 'Every route must contain every checkpoint with the final checkpoint last');
  end if;

  select count(*), count(*) filter (where r.id is null)
    into v_team_count, v_unassigned_count
    from public.teams t
    left join public.routes r on r.id = t.route_id and r.event_id = t.event_id
    where t.event_id = p_event;
  if v_unassigned_count = 1 then
    v_problems := array_append(v_problems, '1 team has no route');
  elsif v_unassigned_count > 1 then
    v_problems := array_append(v_problems, format('%s teams have no route', v_unassigned_count));
  end if;
  if v_team_count = 0 then
    v_problems := array_append(v_problems, 'The event has no teams');
  end if;

  return v_problems;
end $$;

create function public.start_event(p_event uuid) returns void
language plpgsql security invoker as $$
declare
  v_status text;
  v_problems text[];
begin
  select status into v_status from public.events where id = p_event for update;
  if not found then raise exception 'Event not found'; end if;
  if v_status <> 'draft' then raise exception 'Only a draft event can be started'; end if;

  v_problems := public.event_problems(p_event);
  if cardinality(v_problems) > 0 then
    raise exception '%', array_to_string(v_problems, '; ');
  end if;

  update public.events set status = 'live', started_at = clock_timestamp() where id = p_event;
end $$;

create function public.end_event(p_event uuid) returns void
language plpgsql security invoker as $$
begin
  update public.events set status = 'ended', ended_at = clock_timestamp()
    where id = p_event and status = 'live';
  if not found then raise exception 'Only a live event can be ended'; end if;
end $$;

-- Security definer bypasses table RLS after identifying the caller's team.
create function public.my_status() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_team public.teams%rowtype;
  v_event public.events%rowtype;
  v_total int;
  v_hint_text text;
  v_hint_photo_url text;
begin
  select * into v_team from public.teams where user_id = auth.uid();
  if not found then raise exception 'not a team'; end if;

  select * into v_event from public.events where id = v_team.event_id;
  select count(*) into v_total
    from public.route_steps rs
    join public.routes r on r.id = rs.route_id
    where r.id = v_team.route_id and r.event_id = v_team.event_id;

  if v_event.status = 'live' and v_team.finished_at is null and v_total > 0 then
    select c.hint_text, c.hint_photo_url into v_hint_text, v_hint_photo_url
      from public.route_steps rs
      join public.checkpoints c on c.id = rs.checkpoint_id
      where rs.route_id = v_team.route_id and rs.step_order = v_team.current_step_index
        and c.event_id = v_team.event_id;
  end if;

  return jsonb_build_object(
    'team_name', v_team.display_name,
    'event_status', v_event.status,
    'finish_instruction', v_event.finish_instruction,
    'total_steps', v_total,
    'step_number', least(v_team.current_step_index + 1, v_total),
    'finished', v_team.finished_at is not null,
    'hint_text', v_hint_text,
    'hint_photo_url', v_hint_photo_url
  );
end $$;

create function public.process_scan(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_team public.teams%rowtype;
  v_event public.events%rowtype;
  v_checkpoint uuid;
  v_step int;
  v_total int;
  v_result text;
  v_previous_scan timestamptz;
  v_scanned_at timestamptz;
begin
  -- Serialise scans for this team and keep the event live until this scan commits.
  select * into v_team from public.teams where user_id = auth.uid() for update;
  if not found then raise exception 'not a team'; end if;

  select * into v_event from public.events where id = v_team.event_id for share;
  select count(*) into v_total
    from public.route_steps rs
    join public.routes r on r.id = rs.route_id
    where r.id = v_team.route_id and r.event_id = v_team.event_id;

  if v_event.status <> 'live' then
    v_result := 'not_live';
  elsif v_team.finished_at is not null then
    v_result := 'finished';
  else
    select id into v_checkpoint from public.checkpoints
      where scan_token = p_token and event_id = v_team.event_id;
    if v_checkpoint is null then
      v_result := 'unknown';
    else
      if v_total > 0 then
        select step_order into v_step from public.route_steps
          where route_id = v_team.route_id and checkpoint_id = v_checkpoint;
      end if;

      if v_step = v_team.current_step_index then
        v_result := 'accepted';
        v_team.current_step_index := v_team.current_step_index + 1;
        if v_team.current_step_index = v_total then
          v_team.finished_at := clock_timestamp();
        end if;
        update public.teams
          set current_step_index = v_team.current_step_index, finished_at = v_team.finished_at
          where id = v_team.id;
      elsif v_step < v_team.current_step_index then
        v_result := 'duplicate';
      else
        v_result := 'wrong_order';
      end if;
    end if;

    select scanned_at into v_previous_scan from public.scans
      where team_id = v_team.id order by scanned_at desc limit 1;
    v_scanned_at := clock_timestamp();
    insert into public.scans (team_id, checkpoint_id, status, scanned_at, flagged)
      values (v_team.id, v_checkpoint, v_result, v_scanned_at,
              coalesce(v_scanned_at - v_previous_scan < make_interval(secs => v_event.min_scan_interval_seconds), false));
  end if;

  return jsonb_build_object(
    'result', v_result,
    'finished', v_team.finished_at is not null,
    'step_number', least(v_team.current_step_index + 1, v_total),
    'total_steps', v_total
  );
end $$;

revoke all on function public.event_problems(uuid), public.start_event(uuid), public.end_event(uuid),
  public.my_status(), public.process_scan(text) from public, anon;
grant execute on function public.event_problems(uuid), public.start_event(uuid), public.end_event(uuid),
  public.my_status(), public.process_scan(text) to authenticated;
