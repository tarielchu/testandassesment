-- 003: thematic folders, rich questions, grouped questions, test instruction, fullscreen exit code
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  instruction text not null default '',
  sort int not null default 0,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.folders enable row level security;
create policy f_r on public.folders for select using (is_staff('author','proctor','grader'));
create policy f_rw on public.folders for all using (is_staff('author')) with check (is_staff('author'));
grant select, insert, update, delete on public.folders to authenticated;

alter table public.questions add column if not exists folder_id uuid references public.folders(id) on delete set null;
alter table public.questions add column if not exists parent_id uuid references public.questions(id) on delete cascade;
alter table public.questions add column if not exists group_pos int not null default 0;
alter table public.questions add column if not exists created_at timestamptz not null default now();
alter table public.questions drop constraint if exists questions_type_check;
alter table public.questions add constraint questions_type_check check (type = any (array['single','multi','tf','match','order','cloze','numeric','hotspot','short','essay','file','code','info']));
create index if not exists questions_folder_idx on public.questions(folder_id) where not archived;
create index if not exists questions_parent_idx on public.questions(parent_id);

alter table public.tests add column if not exists instruction text not null default '';
alter table public.tests add column if not exists exit_code text;
alter table public.attempts add column if not exists unlocked boolean not null default false;

-- grading: info blocks carry no answer
create or replace function public.grade_answer(q questions, v jsonb, neg numeric)
returns numeric language plpgsql immutable set search_path = public as $$
declare k jsonb := q.answer_key; p numeric := q.points; n int; ok int; bad int; i int; x numeric;
begin
  if q.type in ('short','essay','file','code','info') then return null; end if;
  if q.type = 'single' and (k->'correct') is null then return null; end if;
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

create or replace function public.finalize_attempt(p_attempt uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare a attempts; t tests; q questions; qid uuid; v jsonb; s numeric; total numeric := 0; mx numeric := 0;
begin
  select * into a from attempts where id = p_attempt for update;
  select * into t from tests where id = a.test_id;
  foreach qid in array a.question_ids loop
    select * into q from questions where id = qid;
    if q.type = 'info' then continue; end if;
    select value into v from answers where attempt_id = a.id and question_id = q.id;
    if t.mode = 'survey' then s := null; else s := grade_answer(q, v, t.negative_ratio); end if;
    if q.type in ('short','essay','file','code') and (v is null or v = '""'::jsonb or v = 'null'::jsonb) and t.mode <> 'survey' then s := 0; end if;
    insert into answers(attempt_id, question_id, value, score, auto)
    values (a.id, q.id, v, s, s is not null)
    on conflict (attempt_id, question_id) do update set score = excluded.score, auto = excluded.auto;
    if t.mode <> 'survey' and not (q.type = 'single' and q.answer_key->'correct' is null) then mx := mx + q.points; end if;
    total := total + coalesce(s, 0);
  end loop;
  update attempts set status = p_status, submitted_at = now(), score = total, max_score = mx, last_frame = null where id = a.id;
end $$;

-- picks questions: folder rules {folder, count (0 = all), diff (0 = any), random} or legacy topic rules.
-- A question with children (parent_id) is one unit: it stays together with its children when shuffled.
create or replace function public.participant_start(p_code text, p_device text)
returns uuid language plpgsql security definer set search_path = public as $$
declare p participants; s sessions; t tests; r jsonb; ids uuid[] := '{}'; sec jsonb := '[]'; units jsonb := '[]'; ru jsonb;
        pick uuid[]; nh int; mins int; a attempts; used int; u uuid; grp uuid[]; lim int; dif int; rnd boolean;
begin
  select * into p from participants where upper(code) = upper(trim(p_code));
  if not found then raise exception 'code_not_found'; end if;
  select * into a from attempts where participant_id = p.id and status in ('run','paused') limit 1;
  if found then return a.token; end if;
  select * into s from sessions where id = p.session_id;
  select * into t from tests where id = s.test_id and status = 'published';
  if not found then raise exception 'not_published'; end if;
  select count(*) into used from attempts where participant_id = p.id;
  if t.max_attempts > 0 and used >= t.max_attempts then raise exception 'attempts_used'; end if;
  update participants set consent_at = coalesce(consent_at, now()) where id = p.id;
  for r in select * from jsonb_array_elements(t.rules) loop
    ru := '[]';
    if r ? 'folder' then
      lim := nullif(coalesce((r->>'count')::int, 0), 0);
      dif := coalesce((r->>'diff')::int, 0);
      rnd := coalesce((r->>'random')::boolean, true);
      for u in
        select q.id from questions q
        where q.folder_id = (r->>'folder')::uuid and q.parent_id is null and not q.archived and q.id <> all(ids)
          and (dif = 0 or q.difficulty = dif or (q.type = 'info' and exists(select 1 from questions c where c.parent_id = q.id and not c.archived and c.difficulty = dif)))
        order by case when rnd then random() else 0 end, q.created_at, q.id
        limit lim
      loop
        grp := array[u] || coalesce((select array_agg(c.id order by c.group_pos, c.created_at, c.id) from questions c where c.parent_id = u and not c.archived), '{}');
        ids := ids || grp; ru := ru || jsonb_build_array(to_jsonb(grp));
      end loop;
    else
      nh := round((r->>'count')::int * coalesce((r->>'hardPct')::numeric,0) / 100);
      select array_agg(id) into pick from (
        (select id from questions where topic = r->>'topic' and difficulty = 3 and not archived and parent_id is null and type <> 'info' and id <> all(ids) order by random() limit nh)
        union all
        (select id from questions where topic = r->>'topic' and difficulty < 3 and not archived and parent_id is null and type <> 'info' and id <> all(ids) order by random() limit (r->>'count')::int - nh)
      ) z;
      foreach u in array coalesce(pick, '{}') loop ids := ids || u; ru := ru || jsonb_build_array(jsonb_build_array(u)); end loop;
    end if;
    sec := sec || jsonb_build_array((select coalesce(jsonb_agg(e), '[]') from jsonb_array_elements(ru) g, jsonb_array_elements(g) e));
    units := units || ru;
  end loop;
  if t.mode = 'adaptive' then
    ids := array(select id from questions where (topic in (select r2->>'topic' from jsonb_array_elements(t.rules) r2)
                   or folder_id in (select (r2->>'folder')::uuid from jsonb_array_elements(t.rules) r2 where r2 ? 'folder'))
                 and not archived and type not in ('file','info') and parent_id is null and difficulty = 2 order by random() limit 1);
  elsif t.shuffle_questions and t.mode <> 'section' then
    select coalesce(array_agg(e::uuid order by o1, o2), '{}') into ids
    from (select v, row_number() over (order by random()) o1 from jsonb_array_elements(units) v) g,
         jsonb_array_elements_text(g.v) with ordinality x(e, o2);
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

create or replace function public.participant_adaptive_next(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a attempts; t tests; q questions; v jsonb; s numeric; d int; target int; nxt uuid;
begin
  a := att_by_token(p_token); if a.id is null or a.status <> 'run' then raise exception 'closed'; end if;
  select * into t from tests where id = a.test_id;
  if t.mode <> 'adaptive' then raise exception 'not_adaptive'; end if;
  select * into q from questions where id = a.question_ids[cardinality(a.question_ids)];
  select value into v from answers where attempt_id = a.id and question_id = q.id;
  s := grade_answer(q, v, 0);
  d := greatest(1, least(3, coalesce((a.adaptive->>'diff')::int, 2) + case when s is not null and s >= q.points * 0.99 then 1 else -1 end));
  select sum(coalesce(nullif((r->>'count')::int,0),5)) into target from jsonb_array_elements(t.rules) r;
  if cardinality(a.question_ids) < target then
    select id into nxt from questions where (topic in (select r->>'topic' from jsonb_array_elements(t.rules) r)
        or folder_id in (select (r->>'folder')::uuid from jsonb_array_elements(t.rules) r where r ? 'folder'))
      and not archived and type not in ('file','info') and parent_id is null and id <> all(a.question_ids)
      order by abs(difficulty - d), random() limit 1;
    if nxt is not null then
      update attempts set question_ids = question_ids || nxt, adaptive = jsonb_build_object('diff', d) where id = a.id;
    end if;
  end if;
  return jsonb_build_object('count', cardinality(a.question_ids) + case when nxt is null then 0 else 1 end, 'target', target);
end $$;

create or replace function public.participant_login(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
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
    'extra', p.extra_min, 'strict', t.mode in ('exam','adaptive','section'), 'instruction', t.instruction);
end $$;

create or replace function public.participant_question(p_token uuid, p_index integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a attempts; q questions; v jsonb; t tests;
begin
  a := att_by_token(p_token); if a.id is null then raise exception 'bad_token'; end if;
  if a.status not in ('run','paused') then raise exception 'closed'; end if;
  select * into t from tests where id = a.test_id;
  if t.mode = 'section' and not (a.sections->a.current_section) ? (a.question_ids[p_index+1])::text then
    raise exception 'section_locked'; end if;
  select * into q from questions where id = a.question_ids[p_index+1];
  if q.id is null then raise exception 'no_question'; end if;
  select value into v from answers where attempt_id = a.id and question_id = q.id;
  return jsonb_build_object('id', q.id, 'type', q.type, 'body', q.body, 'payload', q.payload, 'points', q.points,
    'difficulty', q.difficulty, 'answer', v,
    'explanation', case when t.mode = 'practice' then q.explanation end,
    'parent', (select jsonb_build_object('id', pq.id, 'type', pq.type, 'body', pq.body) from questions pq where pq.id = q.parent_id),
    'folder', (select jsonb_build_object('id', f.id, 'name', f.name, 'instruction', f.instruction) from folders f where f.id = q.folder_id and f.instruction <> ''));
end $$;

create or replace function public.participant_state(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a attempts; t tests; p participants;
begin
  a := att_by_token(p_token); if a.id is null then raise exception 'bad_token'; end if;
  select * into t from tests where id = a.test_id;
  select * into p from participants where id = a.participant_id;
  return jsonb_build_object('status', a.status, 'deadline', a.deadline, 'section', a.current_section,
    'section_ends_at', a.section_ends_at, 'count', cardinality(a.question_ids), 'sections', a.sections,
    'question_ids', to_jsonb(a.question_ids),
    'info_ids', (select coalesce(jsonb_agg(id), '[]') from questions where id = any(a.question_ids) and type = 'info'),
    'warning', a.warning, 'test', t.name, 'mode', t.mode, 'shuffle_options', t.shuffle_options,
    'target', (select sum(coalesce(nullif((r->>'count')::int,0),5)) from jsonb_array_elements(t.rules) r),
    'name', case when t.mode='survey' then 'ანონიმური' else p.full_name end,
    'pid', left(p.id::text, 8), 'answered', (select coalesce(jsonb_agg(question_id),'[]') from answers where attempt_id = a.id and value is not null),
    'chat', (select coalesce(jsonb_agg(jsonb_build_object('p',from_proctor,'b',body,'at',at) order by at),'[]') from chat where attempt_id = a.id),
    'unlocked', a.unlocked, 'has_exit_code', coalesce(t.exit_code,'') <> '',
    'server_now', now());
end $$;

create or replace function public.participant_save(p_token uuid, p_question uuid, p_value jsonb)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare a attempts;
begin
  a := att_by_token(p_token);
  if a.id is null or a.status <> 'run' then raise exception 'closed'; end if;
  if a.deadline is not null and now() > a.deadline + interval '30 seconds' then raise exception 'time_over'; end if;
  if not p_question = any(a.question_ids) then raise exception 'not_in_attempt'; end if;
  if (select type from questions where id = p_question) = 'info' then raise exception 'not_in_attempt'; end if;
  if length(p_value::text) > 3000000 then raise exception 'too_large'; end if;
  insert into answers(attempt_id, question_id, value) values (a.id, p_question, p_value)
  on conflict (attempt_id, question_id) do update set value = excluded.value, saved_at = now();
  return now();
end $$;

-- leaving full screen only with the code the admin set on the test
create or replace function public.participant_unlock(p_token uuid, p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
declare a attempts; t tests;
begin
  a := att_by_token(p_token); if a.id is null or a.status not in ('run','paused') then return false; end if;
  select * into t from tests where id = a.test_id;
  if (select count(*) from events where attempt_id = a.id and detail = 'არასწორი გასვლის კოდი' and at > now() - interval '10 minutes') >= 5 then return false; end if;
  if coalesce(t.exit_code,'') = '' or upper(trim(p_code)) <> upper(trim(t.exit_code)) then
    insert into events(attempt_id, kind, detail, weight) values (a.id, 'client', 'არასწორი გასვლის კოდი', 0);
    return false;
  end if;
  update attempts set unlocked = true where id = a.id;
  insert into events(attempt_id, kind, detail, weight) values (a.id, 'client', 'სრული ეკრანიდან გასვლა ადმინის კოდით', 0);
  return true;
end $$;
revoke execute on function public.participant_unlock(uuid, text) from public;
grant execute on function public.participant_unlock(uuid, text) to anon, authenticated;
