alter table public.teams add column username text not null unique;

create function public.lock_team_routes() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if not public.event_is_draft(new.event_id) then
      raise exception 'Teams can only be created while the event is draft';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.route_id is distinct from old.route_id and not public.event_is_draft(old.event_id) then
      raise exception 'Team route assignments are locked once the event has started';
    end if;
  end if;
  return new;
end $$;

create trigger lock_team_routes before insert or update on public.teams
  for each row execute function public.lock_team_routes();

-- Use a numeric suffix so numbering continues past team99.
create function public.highest_team_number() returns text
language sql stable security invoker as $$
  select coalesce(max(substring(username from '^team([0-9]+)$')::numeric), 0)::text
  from public.teams;
$$;

create function public.assign_routes_evenly(p_event uuid) returns void
language sql security invoker as $$
  with ordered_teams as (
    select id, row_number() over (order by length(username), username) - 1 as position
    from public.teams where event_id = p_event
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
