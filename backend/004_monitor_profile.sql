-- 004: proctor fullscreen control, server load stats, own profile
create or replace function public.proctor_action(p_attempt uuid, p_action text, p_text text default null)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare a attempts;
begin
  if not is_staff('proctor') then raise exception 'forbidden'; end if;
  select * into a from attempts where id = p_attempt for update;
  if p_action = 'warn' then
    update attempts set warning = p_text where id = a.id;
    insert into chat(attempt_id, from_proctor, body) values (a.id, true, '⚠ ' || p_text);
  elsif p_action = 'pause' and a.status = 'run' then
    update attempts set status = 'paused', paused_at = now() where id = a.id;
  elsif p_action = 'resume' and a.status = 'paused' then
    update attempts set status = 'run', deadline = deadline + (now() - paused_at),
      section_ends_at = section_ends_at + (now() - paused_at), paused_at = null where id = a.id;
  elsif p_action = 'add_time' then
    update attempts set deadline = deadline + make_interval(mins => coalesce(p_text::int, 5)),
      section_ends_at = section_ends_at + make_interval(mins => coalesce(p_text::int, 5)) where id = a.id;
  elsif p_action = 'terminate' and a.status in ('run','paused') then
    perform finalize_attempt(a.id, 'terminated');
  elsif p_action = 'fs_on' then
    update attempts set unlocked = false where id = a.id;
    insert into events(attempt_id, kind, detail, weight) values (a.id, 'client', 'ზედამხედველმა მოითხოვა სრული ეკრანი', 0);
  elsif p_action = 'fs_off' then
    update attempts set unlocked = true where id = a.id;
    insert into events(attempt_id, kind, detail, weight) values (a.id, 'client', 'ზედამხედველმა გაათავისუფლა სრული ეკრანიდან', 0);
  end if;
  insert into audit_log(actor, actor_label, action)
  values (auth.uid(), coalesce((select full_name from staff where user_id = auth.uid()),'?'), p_action || ': ' || (select full_name from participants where id = a.participant_id));
end $function$;

create or replace function public.staff_server_stats()
returns json language plpgsql stable security definer set search_path to 'public' as $function$
declare r json;
begin
  if not is_staff('proctor','author','grader') then raise exception 'forbidden'; end if;
  select json_build_object(
    'now', now(),
    'db_conn', (select count(*) from pg_stat_activity where datname = current_database()),
    'db_active', (select count(*) from pg_stat_activity where datname = current_database() and state = 'active'),
    'db_size', pg_database_size(current_database()),
    'att_live', (select count(*) from attempts where status in ('run','paused')),
    'cam_live', (select count(*) from attempts where status = 'run' and last_frame_at > now() - interval '30 seconds'),
    'answers_1m', (select count(*) from answers where saved_at > now() - interval '1 minute'),
    'events_1m', (select count(*) from events where at > now() - interval '1 minute'),
    'snaps_1m', (select count(*) from snapshots where at > now() - interval '1 minute')
  ) into r;
  return r;
end $function$;
grant execute on function public.staff_server_stats() to authenticated;

create or replace function public.staff_update_profile(p_name text)
returns void language plpgsql security definer set search_path to 'public' as $function$
begin
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'name_too_short'; end if;
  update staff set full_name = trim(p_name) where user_id = auth.uid();
  if not found then raise exception 'forbidden'; end if;
  insert into audit_log(actor, actor_label, action) values (auth.uid(), trim(p_name), 'პროფილი განახლდა');
end $function$;
grant execute on function public.staff_update_profile(text) to authenticated;
