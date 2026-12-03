-- Shuffle the normal steps of a synced route, leaving the final step in place.
create function public.shuffle_route(p_route uuid) returns void
language sql security invoker as $$
  with shuffled as (
    select rs.checkpoint_id,
           row_number() over (order by random()) - 1 as step_order,
           count(*) over () as normal_count
    from public.route_steps rs
    join public.checkpoints c on c.id = rs.checkpoint_id
    where rs.route_id = p_route and not c.is_final
  )
  update public.route_steps rs
  set step_order = shuffled.step_order
  from shuffled
  where rs.route_id = p_route
    and rs.checkpoint_id = shuffled.checkpoint_id
    and shuffled.normal_count >= 2;
$$;
