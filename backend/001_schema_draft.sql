-- Online testing platform: pilot backend schema (Supabase / Postgres 17)
-- Draft, not yet applied anywhere.
-- Staff (admin, author, proctor, grader) sign in with Supabase Auth.
-- Participants never touch tables directly: they log in with a one-time code and
-- every call goes through SECURITY DEFINER functions that take an attempt token.
-- Correct answers live in questions.answer_key and never leave the server.

create extension if not exists pgcrypto;

-- ---------- staff ----------
create table staff (
  user_id uuid primary key references auth.users on delete cascade,
  full_name text not null,
  role text not null check (role in ('admin','author','proctor','grader')),
  created_at timestamptz not null default now()
);
create or replace function staff_role() returns text language sql stable security definer set search_path=public as
$$ select role from staff where user_id = auth.uid() $$;
create or replace function is_staff(variadic roles text[]) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from staff where user_id = auth.uid() and (role = 'admin' or role = any(roles))) $$;
create or replace function is_staff() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from staff where user_id = auth.uid() and role = 'admin') $$;

create table settings (
  id int primary key default 1 check (id = 1),
  org_name text not null default 'სასწავლო ცენტრი',
  retention_days int not null default 60,
  default_weights jsonb not null default '{"gaze":8,"head":10,"face":25,"id":40,"obj":20,"voice":12,"client":30}'
);
insert into settings default values;

-- ---------- question bank ----------
create table questions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('single','multi','tf','match','order','cloze','numeric','hotspot','short','essay','file','code')),
  topic text not null,
  difficulty int not null check (difficulty between 1 and 3),
  points numeric not null default 1,
  tags text[] not null default '{}',
  body text not null,                 -- question text, may contain $LaTeX$ and [[a|b|c]] for cloze
  payload jsonb not null default '{}',-- what the participant may see: options, left/right items, etc.
  answer_key jsonb not null default '{}', -- server only: correct index/list/value, tolerance, tests, keywords
  explanation text not null default '',
  version int not null default 1,
  archived boolean not null default false,
  updated_by uuid references auth.users,
  updated_at timestamptz not null default now()
);
create table question_history (
  id bigserial primary key,
  question_id uuid not null references questions on delete cascade,
  version int not null,
  snapshot jsonb not null,
  changed_by uuid references auth.users,
  changed_at timestamptz not null default now()
);

-- ---------- tests, sessions, participants ----------
create table tests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mode text not null check (mode in ('exam','practice','adaptive','section','survey')),
  time_limit_min int not null default 0,
  section_min int not null default 5,
  rules jsonb not null,               -- [{topic,count,hardPct}]
  shuffle_questions boolean not null default true,
  shuffle_options boolean not null default true,
  negative_ratio numeric not null default 0,
  pass_pct numeric not null default 60,
  max_attempts int not null default 1, -- 0 = unlimited
  weights jsonb not null default '{"gaze":8,"head":10,"face":25,"id":40,"obj":20,"voice":12,"client":30}',
  threshold_yellow int not null default 30,
  threshold_red int not null default 70,
  status text not null default 'draft' check (status in ('draft','review','published')),
  created_by uuid references auth.users,
  updated_at timestamptz not null default now()
);
create table sessions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references tests,
  name text not null,
  starts_at timestamptz not null,
  entry_window_min int not null default 15,
  duration_min int not null,
  group_name text not null default '',
  created_at timestamptz not null default now()
);
create table participants (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions on delete cascade,
  full_name text not null,
  email text,
  code text not null unique,          -- one-time access code, e.g. K7P-2QM
  extra_min int not null default 0,
  consent_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- attempts ----------
create table attempts (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(), -- bearer token held by the participant's browser
  participant_id uuid not null references participants on delete cascade,
  session_id uuid not null references sessions,
  test_id uuid not null references tests,
  question_ids uuid[] not null,
  sections jsonb not null default '[]',
  current_section int not null default 0,
  section_ends_at timestamptz,
  status text not null default 'run' check (status in ('run','paused','done','terminated')),
  started_at timestamptz not null default now(),
  deadline timestamptz,
  paused_at timestamptz,
  submitted_at timestamptz,
  device_id text,
  last_frame text,                   -- latest low-res webcam JPEG (data URL), overwritten
  last_frame_at timestamptz,
  risk numeric not null default 0,
  warning text,
  score numeric,
  max_score numeric,
  adaptive jsonb not null default '{"diff":2}'
);
create table answers (
  attempt_id uuid not null references attempts on delete cascade,
  question_id uuid not null references questions,
  value jsonb,
  score numeric,                     -- null = waiting for manual grading
  auto boolean not null default true,
  grader_id uuid references auth.users,
  grader_comment text,
  saved_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);
create table events (
  id bigserial primary key,
  attempt_id uuid not null references attempts on delete cascade,
  kind text not null,                -- gaze, head, face, id, obj, voice, client
  detail text not null default '',
  weight numeric not null default 0,
  false_alarm boolean not null default false,
  at timestamptz not null default now()
);
create table snapshots (
  id bigserial primary key,
  attempt_id uuid not null references attempts on delete cascade,
  event_id bigint references events on delete set null,
  img text not null,
  at timestamptz not null default now()
);
create table chat (
  id bigserial primary key,
  attempt_id uuid not null references attempts on delete cascade,
  from_proctor boolean not null,
  body text not null,
  at timestamptz not null default now()
);
create table audit_log (
  id bigserial primary key,
  actor uuid,
  actor_label text not null,
  action text not null,
  at timestamptz not null default now()
);
create index on attempts(session_id);
create index on events(attempt_id, at desc);
create index on answers(question_id);

-- ---------- RLS: staff only; participants go through functions ----------
alter table staff enable row level security;
alter table settings enable row level security;
alter table questions enable row level security;
alter table question_history enable row level security;
alter table tests enable row level security;
alter table sessions enable row level security;
alter table participants enable row level security;
alter table attempts enable row level security;
alter table answers enable row level security;
alter table events enable row level security;
alter table chat enable row level security;
alter table snapshots enable row level security;
alter table audit_log enable row level security;

create policy staff_self on staff for select using (user_id = auth.uid() or is_staff());
create policy staff_admin on staff for all using (is_staff()) with check (is_staff());
create policy settings_read on settings for select using (is_staff('author','proctor','grader'));
create policy settings_admin on settings for update using (is_staff());
create policy q_rw on questions for all using (is_staff('author')) with check (is_staff('author'));
create policy q_grader on questions for select using (is_staff('grader','proctor'));
create policy qh_r on question_history for select using (is_staff('author'));
create policy t_rw on tests for all using (is_staff('author')) with check (is_staff('author'));
create policy t_r on tests for select using (is_staff('proctor','grader'));
create policy s_rw on sessions for all using (is_staff()) with check (is_staff());
create policy s_r on sessions for select using (is_staff('proctor','grader','author'));
create policy p_rw on participants for all using (is_staff()) with check (is_staff());
create policy p_r on participants for select using (is_staff('proctor','grader'));
create policy a_r on attempts for select using (is_staff('proctor','grader'));
create policy a_u on attempts for update using (is_staff('proctor'));
create policy an_r on answers for select using (is_staff('grader'));
create policy an_u on answers for update using (is_staff('grader'));
create policy e_r on events for select using (is_staff('proctor','grader'));
create policy e_u on events for update using (is_staff('proctor'));
create policy sn_r on snapshots for select using (is_staff('proctor','grader'));
create policy c_r on chat for select using (is_staff('proctor'));
create policy c_i on chat for insert with check (is_staff('proctor') and from_proctor);
create policy au_r on audit_log for select using (is_staff());
create policy au_i on audit_log for insert with check (is_staff('author','proctor','grader'));

-- ---------- grading (server side) ----------
create or replace function grade_answer(q questions, v jsonb, neg numeric) returns numeric
language plpgsql immutable as $$
declare k jsonb := q.answer_key; p numeric := q.points; n int; ok int; bad int; i int; x numeric;
begin
  if q.type in ('short','essay','file','code') then return null; end if;
  if q.type = 'single' and (k->'correct') is null then return null; end if;  -- survey item
  if v is null or v = 'null'::jsonb or v = '""'::jsonb or v = '[]'::jsonb then return 0; end if;
  case q.type
  when 'single' then return case when v = k->'correct' then p else -p*neg end;
  when 'tf'     then return case when v = k->'correct' then p else -p*neg end;
  when 'multi' then
    select count(*) filter (where e in (select jsonb_array_elements(k->'correct'))),
           count(*) filter (where e not in (select jsonb_array_elements(k->'correct')))
      into ok, bad from jsonb_array_elements(v) e;
    n := jsonb_array_length(k->'correct');
    return round(greatest(0, (ok - bad)::numeric / n) * p, 2);
  when 'match','order','cloze' then
    n := jsonb_array_length(k->'correct'); ok := 0;
    for i in 0..n-1 loop
      if v->i = k->'correct'->i then ok := ok + 1; end if;
    end loop;
    return round(ok::numeric / n * p, 2);
  when 'numeric' then
    begin x := replace(v #>> '{}', ',', '.')::numeric; exception when others then return 0; end;
    return case when abs(x - (k->>'value')::numeric) <= coalesce((k->>'tol')::numeric,0) + 1e-9 then p else 0 end;
  when 'hotspot' then
    return case when sqrt(power((v->>'x')::numeric - (k->>'x')::numeric,2) + power((v->>'y')::numeric - (k->>'y')::numeric,2))
                     <= (k->>'r')::numeric then p else 0 end;
  else return 0;
  end case;
end $$;

-- ---------- participant API (anon, token based) ----------
create or replace function att_by_token(t uuid) returns attempts language sql stable security definer set search_path=public as
$$ select * from attempts where token = t $$;

-- 1. log in with a code; returns an existing running attempt or a participant summary
create or replace function participant_login(p_code text) returns jsonb
language plpgsql security definer set search_path=public as $$
declare p participants; s sessions; t tests; a attempts; used int;
begin
  select * into p from participants where upper(code) = upper(trim(p_code));
  if not found then return jsonb_build_object('error','code_not_found'); end if;
  select * into s from sessions where id = p.session_id;
  select * into t from tests where id = s.test_id;
  if t.status <> 'published' then return jsonb_build_object('error','not_published'); end if;
  select * into a from attempts where participant_id = p.id and status in ('run','paused') limit 1;
  if found then return jsonb_build_object('resume', a.token); end if;
  select count(*) into used from attempts where participant_id = p.id;
  if t.max_attempts > 0 and used >= t.max_attempts then return jsonb_build_object('error','attempts_used'); end if;
  if t.mode in ('exam','adaptive','section') and now() > s.starts_at + make_interval(mins => s.entry_window_min) then
    return jsonb_build_object('error','entry_window_closed'); end if;
  if t.mode in ('exam','adaptive','section') and now() < s.starts_at - interval '10 minutes' then
    return jsonb_build_object('error','too_early','starts_at', s.starts_at); end if;
  return jsonb_build_object('participant', p.full_name, 'test', t.name, 'mode', t.mode,
    'minutes', case when t.mode='section' then t.section_min * jsonb_array_length(t.rules) else t.time_limit_min end,
    'extra', p.extra_min, 'strict', t.mode in ('exam','adaptive','section'));
end $$;

-- 2. start: consent recorded, questions picked on the server
create or replace function participant_start(p_code text, p_device text) returns uuid
language plpgsql security definer set search_path=public as $$
declare p participants; s sessions; t tests; r jsonb; ids uuid[] := '{}'; sec jsonb := '[]'; pick uuid[]; nh int; mins int; a attempts;
begin
  select * into p from participants where upper(code) = upper(trim(p_code));
  if not found then raise exception 'code_not_found'; end if;
  select * into a from attempts where participant_id = p.id and status in ('run','paused') limit 1;
  if found then return a.token; end if;
  select * into s from sessions where id = p.session_id;
  select * into t from tests where id = s.test_id and status = 'published';
  if not found then raise exception 'not_published'; end if;
  update participants set consent_at = coalesce(consent_at, now()) where id = p.id;
  for r in select * from jsonb_array_elements(t.rules) loop
    nh := round((r->>'count')::int * (r->>'hardPct')::numeric / 100);
    select array_agg(id) into pick from (
      (select id from questions where topic = r->>'topic' and difficulty = 3 and not archived and id <> all(ids) order by random() limit nh)
      union all
      (select id from questions where topic = r->>'topic' and difficulty < 3 and not archived and id <> all(ids) order by random() limit (r->>'count')::int - nh)
    ) z;
    pick := coalesce(pick,'{}');
    ids := ids || pick; sec := sec || jsonb_build_array(to_jsonb(pick));
  end loop;
  if t.mode = 'adaptive' then
    ids := array(select id from questions where topic in (select r2->>'topic' from jsonb_array_elements(t.rules) r2)
                 and not archived and type <> 'file' and difficulty = 2 order by random() limit 1);
  end if;
  if t.shuffle_questions and t.mode not in ('section','adaptive') then
    select array_agg(x order by random()) into ids from unnest(ids) x;
  end if;
  mins := case when t.mode='section' then t.section_min * jsonb_array_length(t.rules) else t.time_limit_min end;
  insert into attempts(participant_id, session_id, test_id, question_ids, sections, deadline, section_ends_at, device_id)
  values (p.id, s.id, t.id, ids, sec,
          case when mins > 0 then now() + make_interval(mins => mins + p.extra_min) end,
          case when t.mode='section' then now() + make_interval(mins => t.section_min) end,
          p_device)
  returning * into a;
  insert into audit_log(actor_label, action) values (p.full_name, 'დაიწყო ტესტი: ' || t.name);
  return a.token;
end $$;

-- 3. state + one question at a time (no answer keys)
create or replace function participant_state(p_token uuid) returns jsonb
language plpgsql security definer set search_path=public as $$
declare a attempts; t tests; p participants;
begin
  a := att_by_token(p_token); if a.id is null then raise exception 'bad_token'; end if;
  select * into t from tests where id = a.test_id;
  select * into p from participants where id = a.participant_id;
  return jsonb_build_object('status', a.status, 'deadline', a.deadline, 'section', a.current_section,
    'section_ends_at', a.section_ends_at, 'count', cardinality(a.question_ids), 'sections', a.sections,
    'warning', a.warning, 'test', t.name, 'mode', t.mode, 'name', case when t.mode='survey' then 'ანონიმური' else p.full_name end,
    'pid', left(p.id::text, 8), 'answered', (select coalesce(jsonb_agg(question_id),'[]') from answers where attempt_id = a.id),
    'chat', (select coalesce(jsonb_agg(jsonb_build_object('p',from_proctor,'b',body,'at',at) order by at),'[]') from chat where attempt_id = a.id),
    'server_now', now());
end $$;

create or replace function participant_question(p_token uuid, p_index int) returns jsonb
language plpgsql security definer set search_path=public as $$
declare a attempts; q questions; v jsonb; t tests;
begin
  a := att_by_token(p_token); if a.id is null then raise exception 'bad_token'; end if;
  if a.status not in ('run','paused') then raise exception 'closed'; end if;
  select * into t from tests where id = a.test_id;
  if t.mode = 'section' and not (a.sections->a.current_section) ? (a.question_ids[p_index+1])::text then
    raise exception 'section_locked'; end if;
  select * into q from questions where id = a.question_ids[p_index+1];
  select value into v from answers where attempt_id = a.id and question_id = q.id;
  return jsonb_build_object('id', q.id, 'type', q.type, 'body', q.body, 'payload', q.payload, 'points', q.points,
    'difficulty', q.difficulty, 'answer', v,
    'explanation', case when t.mode = 'practice' then q.explanation end);
end $$;

-- 4. autosave (also used to flush the offline queue)
create or replace function participant_save(p_token uuid, p_question uuid, p_value jsonb) returns timestamptz
language plpgsql security definer set search_path=public as $$
declare a attempts;
begin
  a := att_by_token(p_token);
  if a.id is null or a.status <> 'run' then raise exception 'closed'; end if;
  if a.deadline is not null and now() > a.deadline + interval '30 seconds' then raise exception 'time_over'; end if;
  if not p_question = any(a.question_ids) then raise exception 'not_in_attempt'; end if;
  insert into answers(attempt_id, question_id, value) values (a.id, p_question, p_value)
  on conflict (attempt_id, question_id) do update set value = excluded.value, saved_at = now();
  return now();
end $$;

-- 5. browser-side proctoring events
create or replace function participant_event(p_token uuid, p_kind text, p_detail text) returns void
language plpgsql security definer set search_path=public as $$
declare a attempts; t tests; w numeric;
begin
  a := att_by_token(p_token); if a.id is null or a.status <> 'run' then return; end if;
  select * into t from tests where id = a.test_id;
  w := coalesce((t.weights->>p_kind)::numeric, 0);
  insert into events(attempt_id, kind, detail, weight) values (a.id, p_kind, left(p_detail, 300), w);
  update attempts set risk = least(100, risk + w) where id = a.id;
end $$;

create or replace function participant_chat(p_token uuid, p_body text) returns void
language plpgsql security definer set search_path=public as $$
declare a attempts;
begin
  a := att_by_token(p_token); if a.id is null then raise exception 'bad_token'; end if;
  insert into chat(attempt_id, from_proctor, body) values (a.id, false, left(p_body, 1000));
end $$;

-- 6. next section (no way back)
create or replace function participant_next_section(p_token uuid) returns void
language plpgsql security definer set search_path=public as $$
declare a attempts; t tests;
begin
  a := att_by_token(p_token); select * into t from tests where id = a.test_id;
  if a.current_section < jsonb_array_length(a.sections) - 1 then
    update attempts set current_section = current_section + 1, section_ends_at = now() + make_interval(mins => t.section_min) where id = a.id;
  end if;
end $$;

-- 7. submit and grade on the server
create or replace function finalize_attempt(p_attempt uuid, p_status text) returns void
language plpgsql security definer set search_path=public as $$
declare a attempts; t tests; q questions; qid uuid; v jsonb; s numeric; total numeric := 0; mx numeric := 0;
begin
  select * into a from attempts where id = p_attempt for update;
  select * into t from tests where id = a.test_id;
  foreach qid in array a.question_ids loop
    select * into q from questions where id = qid;
    select value into v from answers where attempt_id = a.id and question_id = q.id;
    if t.mode = 'survey' then s := null; else s := grade_answer(q, v, t.negative_ratio); end if;
    insert into answers(attempt_id, question_id, value, score, auto)
    values (a.id, q.id, v, s, s is not null)
    on conflict (attempt_id, question_id) do update set score = excluded.score, auto = excluded.auto;
    if not (q.type = 'single' and q.answer_key->'correct' is null) then mx := mx + q.points; end if;
    total := total + coalesce(s, 0);
  end loop;
  update attempts set status = p_status, submitted_at = now(), score = total, max_score = mx where id = a.id;
end $$;

create or replace function participant_submit(p_token uuid) returns jsonb
language plpgsql security definer set search_path=public as $$
declare a attempts; t tests; pend int;
begin
  a := att_by_token(p_token); if a.id is null then raise exception 'bad_token'; end if;
  if a.status in ('run','paused') then perform finalize_attempt(a.id, 'done'); end if;
  a := att_by_token(p_token); select * into t from tests where id = a.test_id;
  select count(*) into pend from answers where attempt_id = a.id and score is null and not (select type='single' from questions where id = question_id);
  return jsonb_build_object('status', a.status, 'mode', t.mode,
    'score', case when t.mode='survey' then null else a.score end, 'max', a.max_score, 'pass_pct', t.pass_pct, 'pending', pend);
end $$;

-- 8. auto-close attempts whose time ran out (schedule with pg_cron every minute)
create or replace function close_expired() returns int language plpgsql security definer set search_path=public as $$
declare r record; n int := 0;
begin
  for r in select id from attempts where status = 'run' and deadline is not null and now() > deadline + interval '30 seconds' loop
    perform finalize_attempt(r.id, 'done'); n := n + 1;
  end loop;
  return n;
end $$;

-- ---------- proctor actions ----------
create or replace function proctor_action(p_attempt uuid, p_action text, p_text text default null) returns void
language plpgsql security definer set search_path=public as $$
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
  elsif p_action = 'terminate' then
    perform finalize_attempt(a.id, 'terminated');
  end if;
  insert into audit_log(actor, actor_label, action)
  values (auth.uid(), coalesce((select full_name from staff where user_id = auth.uid()),'?'), p_action || ': ' || p_attempt);
end $$;


-- ---------- adaptive mode: grade current question, pick next difficulty ----------
create or replace function participant_adaptive_next(p_token uuid) returns jsonb
language plpgsql security definer set search_path=public as $$
declare a attempts; t tests; q questions; v jsonb; s numeric; d int; target int; nxt uuid;
begin
  a := att_by_token(p_token); if a.id is null or a.status <> 'run' then raise exception 'closed'; end if;
  select * into t from tests where id = a.test_id;
  if t.mode <> 'adaptive' then raise exception 'not_adaptive'; end if;
  select * into q from questions where id = a.question_ids[cardinality(a.question_ids)];
  select value into v from answers where attempt_id = a.id and question_id = q.id;
  s := grade_answer(q, v, 0);
  d := greatest(1, least(3, coalesce((a.adaptive->>'diff')::int, 2) + case when s is not null and s >= q.points * 0.99 then 1 else -1 end));
  select sum((r->>'count')::int) into target from jsonb_array_elements(t.rules) r;
  if cardinality(a.question_ids) < target then
    select id into nxt from questions where topic in (select r->>'topic' from jsonb_array_elements(t.rules) r)
      and not archived and type <> 'file' and id <> all(a.question_ids)
      order by abs(difficulty - d), random() limit 1;
    if nxt is not null then
      update attempts set question_ids = question_ids || nxt, adaptive = jsonb_build_object('diff', d) where id = a.id;
    end if;
  end if;
  return jsonb_build_object('count', cardinality(a.question_ids) + case when nxt is null then 0 else 1 end, 'target', target);
end $$;

-- ---------- webcam frames ----------
create or replace function participant_frame(p_token uuid, p_img text, p_keep boolean default false) returns void
language plpgsql security definer set search_path=public as $$
declare a attempts;
begin
  a := att_by_token(p_token); if a.id is null or a.status not in ('run','paused') then return; end if;
  if length(p_img) > 120000 or p_img not like 'data:image/jpeg;base64,%' then raise exception 'bad_frame'; end if;
  update attempts set last_frame = p_img, last_frame_at = now() where id = a.id;
  if p_keep then
    insert into snapshots(attempt_id, event_id, img)
    values (a.id, (select max(id) from events where attempt_id = a.id), p_img);
  end if;
end $$;

-- ---------- manual grading keeps the total in step ----------
create or replace function recompute_score() returns trigger language plpgsql security definer set search_path=public as $$
begin
  update attempts set score = (select coalesce(sum(score),0) from answers where attempt_id = new.attempt_id)
  where id = new.attempt_id and status in ('done','terminated');
  return new;
end $$;
create trigger answers_score after update of score on answers for each row execute function recompute_score();

create or replace function grader_score(p_attempt uuid, p_question uuid, p_score numeric, p_comment text) returns void
language plpgsql security definer set search_path=public as $$
declare mx numeric;
begin
  if not is_staff('grader') then raise exception 'forbidden'; end if;
  select points into mx from questions where id = p_question;
  if p_score < 0 or p_score > mx then raise exception 'score_out_of_range'; end if;
  update answers set score = p_score, auto = false, grader_id = auth.uid(), grader_comment = nullif(p_comment,'')
  where attempt_id = p_attempt and question_id = p_question;
  insert into audit_log(actor, actor_label, action)
  values (auth.uid(), coalesce((select full_name from staff where user_id = auth.uid()),'?'), 'შეფასდა პასუხი: ' || p_score || '/' || mx);
end $$;

create or replace function proctor_false_alarm(p_event bigint) returns void
language plpgsql security definer set search_path=public as $$
declare e events;
begin
  if not is_staff('proctor') then raise exception 'forbidden'; end if;
  update events set false_alarm = true where id = p_event and not false_alarm returning * into e;
  if found then update attempts set risk = greatest(0, risk - e.weight) where id = e.attempt_id; end if;
end $$;

-- verification of certificates by code (public)
create or replace function verify_certificate(p_code text) returns jsonb
language sql stable security definer set search_path=public as $$
  select jsonb_build_object('name', p.full_name, 'test', t.name, 'pct', round(a.score / nullif(a.max_score,0) * 100), 'date', a.submitted_at::date)
  from attempts a join participants p on p.id = a.participant_id join tests t on t.id = a.test_id
  where upper(left(replace(a.id::text,'-',''), 10)) = upper(replace(p_code,'CRT-',''))
    and a.status = 'done' and a.score / nullif(a.max_score,0) * 100 >= t.pass_pct
    and not exists(select 1 from answers x where x.attempt_id = a.id and x.score is null and (select q.answer_key ? 'correct' or q.type in ('short','essay','file','code') from questions q where q.id = x.question_id))
$$;

-- ---------- grants ----------
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from anon, public;
grant execute on function participant_login(text), participant_start(text,text), participant_state(uuid),
  participant_question(uuid,int), participant_save(uuid,uuid,jsonb), participant_event(uuid,text,text),
  participant_chat(uuid,text), participant_next_section(uuid), participant_submit(uuid),
  participant_adaptive_next(uuid), participant_frame(uuid,text,boolean), verify_certificate(text) to anon, authenticated;
grant execute on function proctor_action(uuid,text,text), grader_score(uuid,uuid,numeric,text), proctor_false_alarm(bigint), is_staff(text[]), is_staff(), staff_role() to authenticated;

-- realtime for the proctor dashboard
alter publication supabase_realtime add table attempts, events, chat;
