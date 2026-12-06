create or replace function public.event_problems(p_event uuid) returns text[]
language plpgsql stable security invoker as $$
declare
  v_problems text[] := '{}';
  v_checkpoint_count int;
  v_final_count int;
  v_team_count int;
  v_unassigned_count int;
  v_conflicting_routes text;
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

  -- Compare the full ordered sequence across routes, not just coverage within each.
  for v_conflicting_routes in
    with sequences as (
      select r.id, r.name, array_agg(rs.checkpoint_id order by rs.step_order) as checkpoints
      from public.routes r
      join public.route_steps rs on rs.route_id = r.id
      where r.event_id = p_event
      group by r.id
    )
    select string_agg(name, ', ' order by name, id)
    from sequences group by checkpoints having count(*) > 1
    order by string_agg(name, ', ' order by name, id)
  loop
    v_problems := array_append(v_problems,
      format('Routes %s have identical checkpoint order', v_conflicting_routes));
  end loop;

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
