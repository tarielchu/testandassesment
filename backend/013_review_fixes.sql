-- 013: fixes found in the review of 12.2026. Additive: the page of before this file keeps working with it.
-- Run as one transaction, after 012.

-- 1. Internal functions were callable by every signed-in account (LMS learners included):
--    finalize_attempt(id, 'run') reopened a finished exam.
revoke execute on function public.finalize_attempt(uuid, text), public.close_expired(), public.att_by_token(uuid),
  public.grade_answer(questions, jsonb, numeric) from public, anon, authenticated;

-- 2. Grading: repeated options gave unlimited points; an answer of another shape (the author changed the question's
--    type during the exam, or a hand-made request) stopped the whole attempt from closing.

CREATE OR REPLACE FUNCTION public.grade_answer(q questions, v jsonb, neg numeric)
 RETURNS numeric
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare k jsonb := q.answer_key; p numeric := q.points; n int; ok int; bad int; i int; x numeric;
begin
  if q.type in ('short','essay','file','code','info') then return null; end if;
  if q.type = 'single' and (k->'correct') is null then return null; end if;
  if v is null or v = 'null'::jsonb or v = '""'::jsonb or v = '[]'::jsonb then return 0; end if;
  -- saved while the question still had one right answer (or several), graded by the other kind
  if q.type = 'multi' and jsonb_typeof(v) <> 'array' then v := jsonb_build_array(v); end if;
  if q.type = 'single' and jsonb_typeof(v) = 'array' and jsonb_array_length(v) = 1 then v := v->0; end if;
  if q.type in ('multi','match','order','cloze') and (jsonb_typeof(k->'correct') is distinct from 'array' or jsonb_array_length(k->'correct') = 0) then return 0; end if;
  case q.type
  when 'single' then return case when v = k->'correct' then p else -p*neg end;
  when 'tf'     then return case when v = k->'correct' then p else -p*neg end;
  when 'multi' then
    select count(*) filter (where e in (select jsonb_array_elements(k->'correct'))),
           count(*) filter (where e not in (select jsonb_array_elements(k->'correct')))
      into ok, bad from (select distinct x.e from jsonb_array_elements(v) x(e)) d;
    n := jsonb_array_length(k->'correct');
    return round(least(1, greatest(0, (ok - bad)::numeric / n)) * p, 2);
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
exception when data_exception or case_not_found then return 0; -- an answer that cannot be read is a wrong answer
end $function$;


-- 3. Closing: one attempt that cannot be closed no longer stops the others; only a running attempt is graded.

CREATE OR REPLACE FUNCTION public.finalize_attempt(p_attempt uuid, p_status text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a attempts; t tests; q questions; qid uuid; v jsonb; s numeric; total numeric := 0; mx numeric := 0;
begin
  if p_status not in ('done','terminated') then raise exception 'forbidden'; end if;
  select * into a from attempts where id = p_attempt for update;
  if a.id is null or a.status not in ('run','paused') then return; end if;
  select * into t from tests where id = a.test_id;
  foreach qid in array a.question_ids loop
    select * into q from questions where id = qid;
    if q.id is null or q.type = 'info' then continue; end if;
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
end $function$;

CREATE OR REPLACE FUNCTION public.close_expired()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record; n int := 0;
begin
  for r in select id from attempts where status = 'run' and deadline is not null and now() > deadline + interval '30 seconds' loop
    begin
      perform finalize_attempt(r.id, 'done'); n := n + 1;
    exception when others then raise warning 'attempt % was not closed: %', r.id, sqlerrm;
    end;
  end loop;
  return n;
end $function$;


-- 4. Who may enter and when: the same rule at sign-in and at the start (the start had none, so a test could be
--    opened days early). At the start 10 more minutes are given for the camera and the instruction.
create or replace function public.entry_error(p participants, s sessions, t tests, p_grace int default 0)
returns text language sql stable set search_path = public as $$
  select case
    when s.preview or (p.retake_until is not null and now() < p.retake_until) then null
    when s.ends_at is not null and now() > s.ends_at then 'closed'
    when t.mode in ('exam','adaptive','section') and now() > s.starts_at + make_interval(mins => s.entry_window_min + p_grace) then 'entry_window_closed'
    when now() < s.starts_at - interval '10 minutes' then 'too_early'
  end
$$;
-- seconds of one section, with the participant's extra minutes shared between the sections by their length
create or replace function public.sec_secs(t tests, i int, extra int)
returns int language sql immutable set search_path = public as $$
  select (sec_min(t, i) * 60 * (1 + coalesce(extra, 0)::numeric / greatest(sec_total(t), 1)))::int
$$;
revoke execute on function public.entry_error(participants, sessions, tests, int), public.sec_secs(tests, int, int) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.participant_start(p_code text, p_device text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare p participants; s sessions; t tests; r jsonb; ids uuid[] := '{}'; sec jsonb := '[]'; units jsonb := '[]'; ru jsonb;
        pick uuid[]; nh int; mins int; a attempts; used int; u uuid; grp uuid[]; lim int; dif int; rnd boolean; err text;
begin
  select * into p from participants where upper(code) = upper(trim(p_code)) for update; -- two tabs: one attempt
  if not found then raise exception 'code_not_found'; end if;
  select * into a from attempts where participant_id = p.id and status in ('run','paused') limit 1;
  if found then return a.token; end if;
  select * into s from sessions where id = p.session_id;
  select * into t from tests where id = s.test_id and (status = 'published' or s.preview);
  if not found then raise exception 'not_published'; end if;
  select count(*) into used from attempts where participant_id = p.id;
  if t.max_attempts > 0 and used >= t.max_attempts + p.extra_attempts then raise exception 'attempts_used'; end if;
  err := entry_error(p, s, t, 10); if err is not null then raise exception '%', err; end if;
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
    units := units || case when coalesce((r->>'together')::boolean, false) and jsonb_array_length(ru) > 0 then jsonb_build_array((select coalesce(jsonb_agg(e), '[]') from jsonb_array_elements(ru) g, jsonb_array_elements(g) e)) else ru end;
  end loop;
  if t.mode = 'adaptive' then
    ids := array(select id from questions where (topic in (select r2->>'topic' from jsonb_array_elements(t.rules) r2)
                   or folder_id in (select (r2->>'folder')::uuid from jsonb_array_elements(t.rules) r2 where r2 ? 'folder'))
                 and not archived and type not in ('file','info') and parent_id is null order by abs(difficulty - 2), random() limit 1);
  elsif t.shuffle_questions and t.mode <> 'section' then
    select coalesce(array_agg(e::uuid order by o1, o2), '{}') into ids
    from (select v, row_number() over (order by random()) o1 from jsonb_array_elements(units) v) g,
         jsonb_array_elements_text(g.v) with ordinality x(e, o2);
  end if;
  if cardinality(ids) = 0 then raise exception 'no_questions'; end if;
  mins := case when t.mode='section' then sec_total(t) else t.time_limit_min end;
  insert into attempts(participant_id, session_id, test_id, question_ids, sections, deadline, section_ends_at, device_id)
  values (p.id, s.id, t.id, ids, sec,
          least(case when mins > 0 then now() + make_interval(mins => mins + p.extra_min) end,
                case when p.retake_until is not null and now() < p.retake_until then null else s.ends_at end),
          case when t.mode='section' then now() + make_interval(secs => sec_secs(t, 0, p.extra_min)) end,
          p_device)
  returning * into a;
  insert into audit_log(actor_label, action) values (case when t.mode = 'survey' then 'ანონიმური' else p.full_name end, 'დაიწყო ტესტი: ' || t.name);
  return a.token;
end $function$;

CREATE OR REPLACE FUNCTION public.participant_next_section(p_token uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a attempts; t tests;
begin
  a := att_by_token(p_token); if a.id is null or a.status <> 'run' then return; end if;
  select * into t from tests where id = a.test_id;
  if a.current_section < jsonb_array_length(a.sections) - 1 then
    update attempts set current_section = current_section + 1, section_ends_at = now() + make_interval(secs => sec_secs(t, a.current_section + 1, (select extra_min from participants where id = a.participant_id))) where id = a.id;
  end if;
end $function$;

CREATE OR REPLACE FUNCTION public.participant_login(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare p participants; s sessions; t tests; a attempts; used int; err text;
begin
  select * into p from participants where upper(code) = upper(trim(p_code));
  if not found then return jsonb_build_object('error','code_not_found'); end if;
  select * into s from sessions where id = p.session_id;
  select * into t from tests where id = s.test_id;
  if t.status <> 'published' and not s.preview then return jsonb_build_object('error','not_published'); end if;
  select * into a from attempts where participant_id = p.id and status in ('run','paused') limit 1;
  if found then return jsonb_build_object('resume', a.token); end if;
  select count(*) into used from attempts where participant_id = p.id;
  if t.max_attempts > 0 and used >= t.max_attempts + p.extra_attempts then
    -- a finished attempt: show its result screen (review / appeals) instead of an error
    select * into a from attempts where participant_id = p.id and status in ('done','terminated') order by submitted_at desc limit 1;
    if found and (t.allow_review or t.allow_appeal) then return jsonb_build_object('resume', a.token); end if;
    return jsonb_build_object('error','attempts_used');
  end if;
  err := entry_error(p, s, t);
  if err is not null then
    return jsonb_build_object('error', err) || case when err = 'too_early' then jsonb_build_object('starts_at', s.starts_at) else '{}' end;
  end if;
  return jsonb_build_object('participant', p.full_name, 'test', t.name, 'mode', t.mode,
    'minutes', case when t.mode='section' then sec_total(t) else t.time_limit_min end,
    'extra', p.extra_min, 'strict', t.mode in ('exam','adaptive','section'), 'instruction', t.instruction);
end $function$;


-- 5. The note with the first photos (face and document) is not a violation: every participant started with risk 40.

CREATE OR REPLACE FUNCTION public.participant_event(p_token uuid, p_kind text, p_detail text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a attempts; t tests; w numeric;
begin
  a := att_by_token(p_token); if a.id is null or a.status <> 'run' then return; end if;
  select * into t from tests where id = a.test_id;
  w := case when p_kind = 'id' and p_detail like 'საწყისი კადრები%' then 0 else coalesce((t.weights->>p_kind)::numeric, 0) end;
  insert into events(attempt_id, kind, detail, weight) values (a.id, left(p_kind, 20), left(p_detail, 300), w);
  update attempts set risk = least(100, risk + w) where id = a.id;
end $function$;


-- 6. Practice: "check the answer" and the "understood" button on the proctor's warning called functions that did not
--    exist. After a check the answer is final, otherwise the shown key could be copied into it.
alter table public.answers add column if not exists checked boolean not null default false;
create or replace function public.participant_check(p_token uuid, p_question uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a attempts; t tests; q questions; v jsonb;
begin
  a := att_by_token(p_token); if a.id is null or a.status <> 'run' then raise exception 'closed'; end if;
  select * into t from tests where id = a.test_id;
  if t.mode <> 'practice' or not p_question = any(a.question_ids) then raise exception 'forbidden'; end if;
  select * into q from questions where id = p_question;
  if q.type in ('short','essay','file','code','info') then raise exception 'forbidden'; end if;
  select value into v from answers where attempt_id = a.id and question_id = q.id;
  if v is null or v in ('null'::jsonb, '""'::jsonb, '[]'::jsonb) then raise exception 'answer_first'; end if;
  update answers set checked = true where attempt_id = a.id and question_id = q.id;
  return jsonb_build_object('ok', coalesce(grade_answer(q, v, 0) >= q.points, false), 'key', q.answer_key, 'explanation', q.explanation);
end $$;
create or replace function public.participant_ack_warning(p_token uuid)
returns void language sql security definer set search_path = public as $$
  update attempts set warning = null where token = p_token
$$;
revoke execute on function public.participant_check(uuid, uuid), public.participant_ack_warning(uuid) from public;
grant execute on function public.participant_check(uuid, uuid), public.participant_ack_warning(uuid) to anon, authenticated;

CREATE OR REPLACE FUNCTION public.participant_save(p_token uuid, p_question uuid, p_value jsonb)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a attempts;
begin
  a := att_by_token(p_token);
  if a.id is null or a.status <> 'run' then raise exception 'closed'; end if;
  if a.deadline is not null and now() > a.deadline + interval '30 seconds' then raise exception 'time_over'; end if;
  if not p_question = any(a.question_ids) then raise exception 'not_in_attempt'; end if;
  if (select type from questions where id = p_question) = 'info' then raise exception 'not_in_attempt'; end if;
  if exists (select 1 from answers where attempt_id = a.id and question_id = p_question and checked) then raise exception 'answer_checked'; end if;
  if length(p_value::text) > 3000000 then raise exception 'too_large'; end if;
  insert into answers(attempt_id, question_id, value) values (a.id, p_question, p_value)
  on conflict (attempt_id, question_id) do update set value = excluded.value, saved_at = now();
  return now();
end $function$;

CREATE OR REPLACE FUNCTION public.participant_question(p_token uuid, p_index integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a attempts; q questions; v jsonb; t tests; c boolean;
begin
  a := att_by_token(p_token); if a.id is null then raise exception 'bad_token'; end if;
  if a.status not in ('run','paused') then raise exception 'closed'; end if;
  select * into t from tests where id = a.test_id;
  if t.mode = 'section' and not (a.sections->a.current_section) ? (a.question_ids[p_index+1])::text then
    raise exception 'section_locked'; end if;
  select * into q from questions where id = a.question_ids[p_index+1];
  if q.id is null then raise exception 'no_question'; end if;
  select value, checked into v, c from answers where attempt_id = a.id and question_id = q.id;
  return jsonb_build_object('id', q.id, 'type', q.type, 'body', q.body, 'payload', q.payload, 'points', q.points,
    'difficulty', q.difficulty, 'answer', v,
    'fb', case when c then jsonb_build_object('ok', coalesce(grade_answer(q, v, 0) >= q.points, false), 'key', q.answer_key, 'explanation', q.explanation) end,
    'parent', (select jsonb_build_object('id', pq.id, 'type', pq.type, 'body', pq.body) from questions pq where pq.id = q.parent_id),
    'folder', (select jsonb_build_object('id', f.id, 'name', f.name, 'instruction', f.instruction) from folders f where f.id = q.folder_id and f.instruction <> ''));
end $function$;


-- 7. Results: "passed" is decided here, from the exact percentage (59.6% was shown as passed with the limit 60%);
--    finishing a preview failed on the attempts' link to the session.

CREATE OR REPLACE FUNCTION public.participant_submit(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    'passed', a.status = 'done' and pend = 0 and t.mode <> 'survey' and a.max_score > 0 and a.score / a.max_score * 100 >= t.pass_pct,
    'cert', case when not pv and a.status='done' and pend = 0 and t.mode <> 'survey' and a.max_score > 0 and a.score / a.max_score * 100 >= t.pass_pct
                 then 'CRT-' || upper(left(replace(a.id::text,'-',''), 10)) end);
  if pv then delete from attempts where session_id = a.session_id; delete from sessions where id = a.session_id; end if;  -- preview leaves nothing behind
  return r;
end $function$;

CREATE OR REPLACE FUNCTION public.staff_preview(p_test uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare sid uuid; c text; nm text;
begin
  if not is_staff('author') then raise exception 'forbidden'; end if;
  delete from attempts x using sessions s where s.id = x.session_id and s.preview and s.created_at < now() - interval '1 day';
  delete from sessions where preview and created_at < now() - interval '1 day';
  nm := coalesce((select full_name from staff where user_id = auth.uid()), 'ადმინი');
  insert into sessions(test_id, name, starts_at, entry_window_min, duration_min, group_name, preview)
  values (p_test, 'გადახედვა: ' || nm, now(), 600, 600, 'preview', true) returning id into sid;
  c := 'PRV-' || upper(substr(md5(random()::text), 1, 6));
  insert into participants(session_id, full_name, code) values (sid, 'გადახედვა (' || nm || ')', c);
  return c;
end $function$;

CREATE OR REPLACE FUNCTION public.participant_review(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a attempts; t tests;
begin
  a := att_by_token(p_token); if a.id is null then raise exception 'bad_token'; end if;
  if a.status not in ('done','terminated') then raise exception 'forbidden'; end if;
  select * into t from tests where id = a.test_id;
  if not (t.allow_review or t.allow_appeal) or t.mode = 'survey' then raise exception 'forbidden'; end if;
  return jsonb_build_object('appeal', t.allow_appeal, 'review', t.allow_review,
    'score', a.score, 'max', a.max_score, 'pass_pct', t.pass_pct,
    'passed', a.status = 'done' and a.max_score > 0 and a.score / a.max_score * 100 >= t.pass_pct, 'test', t.name,
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
      'id', q.id, 'n', o.n, 'type', q.type, 'body', q.body, 'points', q.points,
      'payload', q.payload, -- the options were on the participant's screen; without them the answer reads "0"
      'key', case when t.allow_review then q.answer_key end,
      'explanation', case when t.allow_review then q.explanation end,
      'value', x.value, 'score', x.score, 'comment', x.grader_comment,
      'appeal', (select jsonb_build_object('status', ap.status, 'body', ap.body, 'response', ap.response, 'at', ap.created_at)
                 from appeals ap where ap.attempt_id = a.id and ap.question_id = q.id order by ap.id desc limit 1)
    ) order by o.n), '[]')
    from unnest(a.question_ids) with ordinality o(qid, n)
    join questions q on q.id = o.qid and q.type <> 'info'
    left join answers x on x.attempt_id = a.id and x.question_id = q.id));
end $function$;

CREATE OR REPLACE FUNCTION public.participant_history(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare p participants;
begin
  select * into p from participants where upper(code) = upper(trim(p_code));
  if not found then return jsonb_build_object('error','code_not_found'); end if;
  return jsonb_build_object('name', p.full_name, 'by_email', p.email is not null and p.email <> '',
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
        'test', t.name, 'session', s.name, 'mode', t.mode, 'at', a.submitted_at, 'status', a.status,
        'pct', case when t.mode <> 'survey' and a.max_score > 0 then round(greatest(a.score,0) / a.max_score * 100) end,
        'pass_pct', t.pass_pct,
        'passed', a.status = 'done' and t.mode <> 'survey' and a.max_score > 0 and a.score / a.max_score * 100 >= t.pass_pct,
        'pending', exists(select 1 from answers x join questions q on q.id = x.question_id where x.attempt_id = a.id and x.score is null and q.type in ('short','essay','file','code')),
        'cert', case when a.status = 'done' and t.mode <> 'survey' and a.max_score > 0 and a.score / a.max_score * 100 >= t.pass_pct
                      and not exists(select 1 from answers x join questions q on q.id = x.question_id where x.attempt_id = a.id and x.score is null and q.type in ('short','essay','file','code'))
                     then 'CRT-' || upper(left(replace(a.id::text,'-',''), 10)) end
      ) order by a.submitted_at desc), '[]')
      from attempts a join participants pp on pp.id = a.participant_id join sessions s on s.id = a.session_id join tests t on t.id = a.test_id
      where a.status in ('done','terminated')
        and (pp.id = p.id or (coalesce(p.email,'') <> '' and lower(pp.email) = lower(p.email)))));
end $function$;


-- 8. Two jobs: attempts whose time is over are closed by themselves, and the photos are deleted after the number of
--    days in the settings (an open appeal keeps its photos). The live database already has both under these names,
--    written by hand: the same names replace them instead of adding a second pair.
create or replace function public.purge_snapshots()
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from snapshots s using attempts a
  where a.id = s.attempt_id and a.status in ('done','terminated')
    and coalesce(a.submitted_at, a.started_at) < now() - make_interval(days => greatest(1, coalesce((select retention_days from settings where id = 1), 60)))
    and not exists (select 1 from appeals ap where ap.attempt_id = a.id and ap.status = 'open');
  get diagnostics n = row_count;
  update attempts set last_frame = null where status in ('done','terminated') and last_frame is not null;
  if n > 0 then insert into audit_log(actor_label, action) values ('სისტემა', 'ვადაგასული კადრები წაიშალა: ' || n); end if;
  return n;
end $$;
revoke execute on function public.purge_snapshots() from public, anon, authenticated;
select cron.schedule('close-expired-attempts', '* * * * *', 'select public.close_expired()');
select cron.schedule('drop-old-frames', '17 3 * * *', 'select public.purge_snapshots()');
