create or replace function public.lock_team_routes() returns trigger language plpgsql as $$
declare
  v_event uuid;
  v_status text;
begin
  if tg_op = 'INSERT' then
    v_event := new.event_id;
  elsif new.route_id is distinct from old.route_id then
    v_event := old.event_id;
  else
    return new;
  end if;

  -- Match scans and resets: lock the team first on updates, then its event.
  -- Start already holds an exclusive event lock while validating assignments.
  select status into v_status from public.events where id = v_event for share;
  if v_status <> 'draft' then
    if tg_op = 'INSERT' then
      raise exception 'Teams can only be created while the event is draft';
    end if;
    raise exception 'Team route assignments are locked once the event has started';
  end if;
  return new;
end $$;

create or replace function public.assign_routes_evenly(p_event uuid) returns void
language sql security invoker as $$
  -- Match reset_event_progress before any row trigger takes the event lock.
  with locked_teams as materialized (
    select id, username from public.teams where event_id = p_event order by id for update
  ), ordered_teams as (
    select id, row_number() over (order by length(username), username) - 1 as position
    from locked_teams
  ), ordered_routes as (
    select id, row_number() over (order by created_at, id) - 1 as position,
           count(*) over () as total
    from public.routes where event_id = p_event
  )
  update public.teams as team
  set route_id = route.id
  from ordered_teams as ordered
  join ordered_routes as route on route.position = mod(ordered.position, route.total)
  where team.id = ordered.id and team.route_id is distinct from route.id;
$$;
