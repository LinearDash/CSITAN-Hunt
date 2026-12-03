-- Milestone 2: lock rules and route helpers.
-- All functions run as the caller (security invoker), so admin-only RLS still applies.

-- ---------- lock rules ----------
-- Once an event is not draft: checkpoints, routes and route order are frozen.
-- Hint text and hint photo stay editable. A live event cannot be deleted.

-- True for draft events. Also true when the event row is gone (cascade delete in progress).
create function public.event_is_draft(p_event uuid) returns boolean
language sql stable as $$
  select coalesce((select status = 'draft' from public.events where id = p_event), true);
$$;

create function public.lock_checkpoints() returns trigger language plpgsql as $$
declare v_event uuid := case when tg_op = 'DELETE' then old.event_id else new.event_id end;
begin
  if not public.event_is_draft(v_event) then
    -- Allowed after draft: changing only hint_text / hint_photo_url.
    if not (tg_op = 'UPDATE' and new.event_id = old.event_id and new.name = old.name
            and new.is_final = old.is_final and new.scan_token = old.scan_token) then
      raise exception 'Checkpoints are locked once the event has started';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

create trigger lock_checkpoints before insert or update or delete on public.checkpoints
  for each row execute function public.lock_checkpoints();

create function public.lock_routes() returns trigger language plpgsql as $$
declare v_event uuid := case when tg_op = 'DELETE' then old.event_id else new.event_id end;
begin
  if not public.event_is_draft(v_event) then
    raise exception 'Routes are locked once the event has started';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

create trigger lock_routes before insert or update or delete on public.routes
  for each row execute function public.lock_routes();

create function public.lock_route_steps() returns trigger language plpgsql as $$
declare
  v_route uuid := case when tg_op = 'DELETE' then old.route_id else new.route_id end;
  v_event uuid;
begin
  select event_id into v_event from public.routes where id = v_route;
  if not public.event_is_draft(v_event) then
    raise exception 'Route order is locked once the event has started';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

create trigger lock_route_steps before insert or update or delete on public.route_steps
  for each row execute function public.lock_route_steps();

create function public.block_live_event_delete() returns trigger language plpgsql as $$
begin
  if old.status = 'live' then raise exception 'A live event cannot be deleted'; end if;
  return old;
end $$;

create trigger block_live_event_delete before delete on public.events
  for each row execute function public.block_live_event_delete();

-- ---------- route helpers ----------

-- Makes every route of the event contain every checkpoint exactly once:
-- existing order is kept, new checkpoints go to the end, the final checkpoint is last.
create function public.resync_routes(p_event uuid) returns void
language plpgsql as $$
declare
  r record;
  ids uuid[];
begin
  for r in select id from public.routes where event_id = p_event loop
    select array_agg(c.id order by c.is_final, coalesce(rs.step_order, 2147483647), c.created_at)
      into ids
      from public.checkpoints c
      left join public.route_steps rs on rs.route_id = r.id and rs.checkpoint_id = c.id
     where c.event_id = p_event;

    delete from public.route_steps where route_id = r.id;
    insert into public.route_steps (route_id, checkpoint_id, step_order)
      select r.id, t.cid, t.n - 1 from unnest(ids) with ordinality as t(cid, n);
  end loop;
end $$;

-- Moves a step one place up (p_dir = -1) or down (p_dir = 1). The final checkpoint never moves
-- and nothing can pass it. The unique(step_order) constraint is deferred, so the swap is safe.
create function public.move_route_step(p_route uuid, p_checkpoint uuid, p_dir int) returns void
language plpgsql as $$
declare
  v_pos int;
  v_nb uuid;
  v_nb_pos int;
begin
  if p_dir not in (-1, 1) then return; end if;

  select rs.step_order into v_pos from public.route_steps rs
   join public.checkpoints c on c.id = rs.checkpoint_id
   where rs.route_id = p_route and rs.checkpoint_id = p_checkpoint and not c.is_final;
  if v_pos is null then return; end if;

  select rs.checkpoint_id, rs.step_order into v_nb, v_nb_pos from public.route_steps rs
   join public.checkpoints c on c.id = rs.checkpoint_id
   where rs.route_id = p_route and rs.step_order = v_pos + p_dir and not c.is_final;
  if v_nb is null then return; end if;

  update public.route_steps
     set step_order = case checkpoint_id when p_checkpoint then v_nb_pos else v_pos end
   where route_id = p_route and checkpoint_id in (p_checkpoint, v_nb);
end $$;

-- Makes one checkpoint the event's final one (clears the old one first) and fixes the routes.
create function public.set_final_checkpoint(p_checkpoint uuid) returns void
language plpgsql as $$
declare v_event uuid;
begin
  select event_id into v_event from public.checkpoints where id = p_checkpoint;
  if v_event is null then return; end if;
  update public.checkpoints set is_final = false where event_id = v_event and is_final;
  update public.checkpoints set is_final = true where id = p_checkpoint;
  perform public.resync_routes(v_event);
end $$;
