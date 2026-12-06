create or replace function public.process_scan(p_token text) returns jsonb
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
    -- Keep valid progress unchanged, but bound rejected scan writes per team.
    if v_result = 'accepted' or v_previous_scan is null
       or v_scanned_at - v_previous_scan >= make_interval(secs => greatest(v_event.min_scan_interval_seconds, 1)) then
      insert into public.scans (team_id, checkpoint_id, status, scanned_at, flagged)
        values (v_team.id, v_checkpoint, v_result, v_scanned_at,
                coalesce(v_scanned_at - v_previous_scan < make_interval(secs => v_event.min_scan_interval_seconds), false));
    end if;
  end if;

  return jsonb_build_object(
    'result', v_result,
    'finished', v_team.finished_at is not null,
    'step_number', least(v_team.current_step_index + 1, v_total),
    'total_steps', v_total
  );
end $$;
