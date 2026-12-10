-- 008b: test preview sessions and nightly backups (paste into Supabase SQL Editor)

alter table sessions add column if not exists preview boolean not null default false;



do $$
declare d text;
begin
  d := pg_get_functiondef('public.participant_login(text)'::regprocedure);
  d := replace(d, 'if t.status <> ''published'' then', 'if t.status <> ''published'' and not s.preview then');
  execute d;
  d := pg_get_functiondef('public.participant_start(text,text)'::regprocedure);
  d := replace(d, 'select * into t from tests where id = s.test_id and status = ''published'';', 'select * into t from tests where id = s.test_id and (status = ''published'' or s.preview);');
  execute d;
end $$;

create or replace function public.participant_submit(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a attempts; t tests; pend int; r jsonb; pv boolean;
begin
  a := att_by_token(p_token); if a.id is null then raise exception 'bad_token'; end if;
  if a.status in ('run','paused') then perform finalize_attempt(a.id, 'done'); end if;
  a := att_by_token(p_token); select * into t from tests where id = a.test_id;
  select count(*) into pend from answers x join questions q on q.id = x.question_id
    where x.attempt_id = a.id and x.score is null and q.type in ('short','essay','file','code');
  if t.mode = 'survey' then pend := 0; end if;
  select preview into pv from sessions where id = a.session_id;
  r := jsonb_build_object('status', a.status, 'mode', t.mode, 'preview', pv,
    'score', case when t.mode='survey' then null else a.score end, 'max', a.max_score, 'pass_pct', t.pass_pct, 'pending', pend,
    'cert', case when not pv and a.status='done' and pend = 0 and t.mode <> 'survey' and a.max_score > 0 and a.score / a.max_score * 100 >= t.pass_pct
                 then 'CRT-' || upper(left(replace(a.id::text,'-',''), 10)) end);
  if pv then delete from sessions where id = a.session_id; end if;  -- preview leaves nothing behind
  return r;
end $$;

create or replace function public.staff_preview(p_test uuid)
returns text language plpgsql security definer set search_path = public as $$
declare sid uuid; c text; nm text;
begin
  if not is_staff('author') then raise exception 'forbidden'; end if;
  delete from sessions where preview and created_at < now() - interval '1 day';
  nm := coalesce((select full_name from staff where user_id = auth.uid()), 'ადმინი');
  insert into sessions(test_id, name, starts_at, entry_window_min, duration_min, group_name, preview)
  values (p_test, 'გადახედვა: ' || nm, now(), 600, 600, 'preview', true) returning id into sid;
  c := 'PRV-' || upper(substr(md5(random()::text), 1, 6));
  insert into participants(session_id, full_name, code) values (sid, 'გადახედვა (' || nm || ')', c);
  return c;
end $$;
revoke execute on function public.staff_preview(uuid) from public, anon;
grant execute on function public.staff_preview(uuid) to authenticated;

-- backups: a JSON copy of the main tables, nightly, last 7 kept
create table if not exists backups (id bigserial primary key, at timestamptz not null default now(), kind text not null default 'auto', size_kb int, data jsonb not null);
alter table backups enable row level security;
drop policy if exists bk_r on backups;
create policy bk_r on backups for select using (is_staff());

create or replace function public.make_backup(p_kind text default 'auto')
returns bigint language plpgsql security definer set search_path = public as $$
declare d jsonb; i bigint;
begin
  d := jsonb_build_object(
    'tests', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from tests x),
    'folders', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from folders x),
    'questions', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from questions x),
    'sessions', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from sessions x where not preview),
    'participants', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from participants x),
    'attempts', (select coalesce(jsonb_agg(to_jsonb(x) - 'last_frame'), '[]') from attempts x),
    'answers', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from answers x),
    'appeals', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from appeals x),
    'staff', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from staff x),
    'audit_log', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from audit_log x where at > now() - interval '90 days'));
  insert into backups(kind, size_kb, data) values (p_kind, length(d::text) / 1024, d) returning id into i;
  delete from backups where id not in (select id from backups order by id desc limit 7);
  return i;
end $$;
revoke execute on function public.make_backup(text) from public, anon, authenticated;

create or replace function public.staff_backup_now()
returns bigint language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'forbidden'; end if;
  insert into audit_log(actor, actor_label, action) values (auth.uid(), coalesce((select full_name from staff where user_id = auth.uid()),'?'), 'შეიქმნა სარეზერვო ასლი');
  return make_backup('manual');
end $$;
revoke execute on function public.staff_backup_now() from public, anon;
grant execute on function public.staff_backup_now() to authenticated;

-- nightly backup at 01:00 UTC (05:00 Tbilisi)
create extension if not exists pg_cron;
select cron.schedule('nightly-backup', '0 1 * * *', $$select public.make_backup('auto')$$);
