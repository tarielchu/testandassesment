-- 007: schedule end time, retakes, review + appeals, and grader scores now update the attempt total

alter table sessions add column if not exists ends_at timestamptz;
alter table participants add column if not exists extra_attempts int not null default 0;
alter table participants add column if not exists retake_until timestamptz;
alter table tests add column if not exists allow_review boolean not null default false;
alter table tests add column if not exists allow_appeal boolean not null default false;

create table if not exists appeals (
  id bigserial primary key,
  attempt_id uuid not null references attempts on delete cascade,
  question_id uuid not null references questions on delete cascade,
  body text not null,
  status text not null default 'open' check (status in ('open','accepted','rejected')),
  response text,
  old_score numeric,
  new_score numeric,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid
);
create index if not exists appeals_status on appeals(status, created_at);
alter table appeals enable row level security;
drop policy if exists ap_r on appeals;
create policy ap_r on appeals for select using (is_staff('grader','proctor'));

-- total score of an attempt = sum of its answer scores
create or replace function public.recalc_attempt(p_attempt uuid) returns void
language sql security definer set search_path = public as $$
  update attempts set score = coalesce((select sum(score) from answers where attempt_id = p_attempt), 0)
  where id = p_attempt and status in ('done','terminated');
$$;
revoke execute on function public.recalc_attempt(uuid) from public, anon, authenticated;

create or replace function public.grader_score(p_attempt uuid, p_question uuid, p_score numeric, p_comment text)
returns void language plpgsql security definer set search_path = public as $$
declare mx numeric;
begin
  if not is_staff('grader') then raise exception 'forbidden'; end if;
  select points into mx from questions where id = p_question;
  if p_score < 0 or p_score > mx then raise exception 'score_out_of_range'; end if;
  update answers set score = p_score, auto = false, grader_id = auth.uid(), grader_comment = nullif(p_comment,'')
  where attempt_id = p_attempt and question_id = p_question;
  if not found then
    insert into answers(attempt_id, question_id, value, score, auto, grader_id, grader_comment)
    values (p_attempt, p_question, null, p_score, false, auth.uid(), nullif(p_comment,''));
  end if;
  perform recalc_attempt(p_attempt);
  insert into audit_log(actor, actor_label, action)
  values (auth.uid(), coalesce((select full_name from staff where user_id = auth.uid()),'?'), 'შეფასდა პასუხი: ' || p_score || '/' || mx);
end $$;

-- fix totals of attempts graded before this change
update attempts a set score = coalesce((select sum(score) from answers x where x.attempt_id = a.id), 0)
where status in ('done','terminated');

create or replace function public.participant_login(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p participants; s sessions; t tests; a attempts; used int; retake boolean;
begin
  select * into p from participants where upper(code) = upper(trim(p_code));
  if not found then return jsonb_build_object('error','code_not_found'); end if;
  select * into s from sessions where id = p.session_id;
  select * into t from tests where id = s.test_id;
  if t.status <> 'published' then return jsonb_build_object('error','not_published'); end if;
  select * into a from attempts where participant_id = p.id and status in ('run','paused') limit 1;
  if found then return jsonb_build_object('resume', a.token); end if;
  retake := p.retake_until is not null and now() < p.retake_until;
  select count(*) into used from attempts where participant_id = p.id;
  if t.max_attempts > 0 and used >= t.max_attempts + p.extra_attempts then
    -- a finished attempt: show its result screen (review / appeals) instead of an error
    select * into a from attempts where participant_id = p.id and status in ('done','terminated') order by submitted_at desc limit 1;
    if found and (t.allow_review or t.allow_appeal) then return jsonb_build_object('resume', a.token); end if;
    return jsonb_build_object('error','attempts_used');
  end if;
  if not retake then
    if s.ends_at is not null and now() > s.ends_at then return jsonb_build_object('error','closed'); end if;
    if t.mode in ('exam','adaptive','section') and now() > s.starts_at + make_interval(mins => s.entry_window_min) then
      return jsonb_build_object('error','entry_window_closed'); end if;
    if now() < s.starts_at - interval '10 minutes' then
      return jsonb_build_object('error','too_early','starts_at', s.starts_at); end if;
  end if;
  return jsonb_build_object('participant', p.full_name, 'test', t.name, 'mode', t.mode,
    'minutes', case when t.mode='section' then t.section_min * jsonb_array_length(t.rules) else t.time_limit_min end,
    'extra', p.extra_min, 'strict', t.mode in ('exam','adaptive','section'), 'instruction', t.instruction);
end $$;

-- review of a finished attempt (only when the test allows it)
create or replace function public.participant_review(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a attempts; t tests;
begin
  a := att_by_token(p_token); if a.id is null then raise exception 'bad_token'; end if;
  if a.status not in ('done','terminated') then raise exception 'forbidden'; end if;
  select * into t from tests where id = a.test_id;
  if not (t.allow_review or t.allow_appeal) or t.mode = 'survey' then raise exception 'forbidden'; end if;
  return jsonb_build_object('appeal', t.allow_appeal, 'review', t.allow_review,
    'score', a.score, 'max', a.max_score, 'pass_pct', t.pass_pct, 'test', t.name,
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
      'id', q.id, 'n', o.n, 'type', q.type, 'body', q.body, 'points', q.points,
      'payload', case when t.allow_review then q.payload end,
      'key', case when t.allow_review then q.answer_key end,
      'explanation', case when t.allow_review then q.explanation end,
      'value', x.value, 'score', x.score, 'comment', x.grader_comment,
      'appeal', (select jsonb_build_object('status', ap.status, 'body', ap.body, 'response', ap.response, 'at', ap.created_at)
                 from appeals ap where ap.attempt_id = a.id and ap.question_id = q.id order by ap.id desc limit 1)
    ) order by o.n), '[]')
    from unnest(a.question_ids) with ordinality o(qid, n)
    join questions q on q.id = o.qid and q.type <> 'info'
    left join answers x on x.attempt_id = a.id and x.question_id = q.id));
end $$;

create or replace function public.participant_appeal(p_token uuid, p_question uuid, p_body text)
returns void language plpgsql security definer set search_path = public as $$
declare a attempts; t tests;
begin
  a := att_by_token(p_token); if a.id is null then raise exception 'bad_token'; end if;
  if a.status not in ('done','terminated') then raise exception 'forbidden'; end if;
  select * into t from tests where id = a.test_id;
  if not t.allow_appeal then raise exception 'forbidden'; end if;
  if not (p_question = any(a.question_ids)) then raise exception 'forbidden'; end if;
  if length(trim(coalesce(p_body,''))) < 5 then raise exception 'appeal_too_short'; end if;
  if exists(select 1 from appeals where attempt_id = a.id and question_id = p_question) then raise exception 'appeal_exists'; end if;
  if (select count(*) from appeals where attempt_id = a.id) >= 20 then raise exception 'forbidden'; end if;
  insert into appeals(attempt_id, question_id, body, old_score)
  values (a.id, p_question, left(trim(p_body), 2000), (select score from answers where attempt_id = a.id and question_id = p_question));
  insert into audit_log(actor_label, action)
  values ((select full_name from participants where id = a.participant_id), 'აპელაცია: ' || t.name);
end $$;

create or replace function public.staff_resolve_appeal(p_id bigint, p_accept boolean, p_score numeric, p_response text)
returns void language plpgsql security definer set search_path = public as $$
declare ap appeals;
begin
  if not is_staff('grader') then raise exception 'forbidden'; end if;
  select * into ap from appeals where id = p_id for update;
  if ap.id is null or ap.status <> 'open' then raise exception 'forbidden'; end if;
  if p_accept and p_score is not null then
    perform grader_score(ap.attempt_id, ap.question_id, p_score, 'აპელაცია: ' || coalesce(p_response,''));
  end if;
  update appeals set status = case when p_accept then 'accepted' else 'rejected' end,
    response = nullif(trim(coalesce(p_response,'')),''), new_score = case when p_accept then p_score end,
    resolved_at = now(), resolved_by = auth.uid() where id = p_id;
  insert into audit_log(actor, actor_label, action)
  values (auth.uid(), coalesce((select full_name from staff where user_id = auth.uid()),'?'),
    'აპელაცია ' || case when p_accept then 'დაკმაყოფილდა' else 'არ დაკმაყოფილდა' end);
end $$;

create or replace function public.staff_grant_retake(p_participant uuid, p_hours int default 24)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_staff('proctor') then raise exception 'forbidden'; end if;
  update participants set extra_attempts = extra_attempts + 1,
    retake_until = now() + make_interval(hours => greatest(1, least(coalesce(p_hours,24), 720)))
  where id = p_participant;
  if not found then raise exception 'forbidden'; end if;
  insert into audit_log(actor, actor_label, action)
  values (auth.uid(), coalesce((select full_name from staff where user_id = auth.uid()),'?'),
    'ხელახალი ცდა: ' || (select full_name from participants where id = p_participant));
end $$;

revoke execute on function public.participant_review(uuid) from public;
revoke execute on function public.participant_appeal(uuid, uuid, text) from public;
grant execute on function public.participant_review(uuid) to anon, authenticated;
grant execute on function public.participant_appeal(uuid, uuid, text) to anon, authenticated;
revoke execute on function public.staff_resolve_appeal(bigint, boolean, numeric, text) from public, anon;
revoke execute on function public.staff_grant_retake(uuid, int) from public, anon;
grant execute on function public.staff_resolve_appeal(bigint, boolean, numeric, text) to authenticated;
grant execute on function public.staff_grant_retake(uuid, int) to authenticated;
