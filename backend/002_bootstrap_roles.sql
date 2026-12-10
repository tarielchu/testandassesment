-- one-time admin setup code, role management, bigger answer limit
alter table public.settings add column if not exists bootstrap_code text;
-- the one-time admin setup code is set separately and is not stored here
revoke execute on function public.recompute_score() from public, anon, authenticated;
drop function if exists public.staff_bootstrap(text);

create or replace function public.staff_bootstrap(p_name text, p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if exists(select 1 from staff where user_id = auth.uid()) then return staff_role(); end if;
  select bootstrap_code into c from settings where id = 1 for update;
  if c is null or upper(trim(p_code)) <> c then raise exception 'bad_setup_code'; end if;
  insert into staff(user_id, full_name, role) values (auth.uid(), left(p_name, 120), 'admin');
  update settings set bootstrap_code = null where id = 1;
  insert into audit_log(actor, actor_label, action) values (auth.uid(), left(p_name,120), 'ადმინისტრატორი შეიქმნა');
  return 'admin';
end $$;
revoke execute on function public.staff_bootstrap(text, text) from public, anon;
grant execute on function public.staff_bootstrap(text, text) to authenticated;

create or replace function public.admin_set_role(p_email text, p_name text, p_role text)
returns text language plpgsql security definer set search_path = public, auth as $$
declare uid uuid;
begin
  if not is_staff() then raise exception 'forbidden'; end if;
  if p_role not in ('admin','author','proctor','grader','none') then raise exception 'bad_role'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then raise exception 'user_not_found'; end if;
  if uid = auth.uid() and p_role <> 'admin' then raise exception 'cannot_demote_self'; end if;
  if p_role = 'none' then
    delete from staff where user_id = uid;
  else
    insert into staff(user_id, full_name, role) values (uid, coalesce(nullif(trim(p_name),''), p_email), p_role)
    on conflict (user_id) do update set role = excluded.role,
      full_name = coalesce(nullif(trim(p_name),''), staff.full_name);
  end if;
  insert into audit_log(actor, actor_label, action)
  values (auth.uid(), coalesce((select full_name from staff where user_id = auth.uid()),'?'), 'როლი: ' || p_email || ' → ' || p_role);
  return p_role;
end $$;
revoke execute on function public.admin_set_role(text, text, text) from public, anon;
grant execute on function public.admin_set_role(text, text, text) to authenticated;

create or replace function public.participant_save(p_token uuid, p_question uuid, p_value jsonb)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare a attempts;
begin
  a := att_by_token(p_token);
  if a.id is null or a.status <> 'run' then raise exception 'closed'; end if;
  if a.deadline is not null and now() > a.deadline + interval '30 seconds' then raise exception 'time_over'; end if;
  if not p_question = any(a.question_ids) then raise exception 'not_in_attempt'; end if;
  if length(p_value::text) > 3000000 then raise exception 'too_large'; end if;
  insert into answers(attempt_id, question_id, value) values (a.id, p_question, p_value)
  on conflict (attempt_id, question_id) do update set value = excluded.value, saved_at = now();
  return now();
end $$;
