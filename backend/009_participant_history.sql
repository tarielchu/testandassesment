-- 009: participant history ("my results") by any of their codes; also lists attempts under the same e-mail
create or replace function public.participant_history(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p participants;
begin
  select * into p from participants where upper(code) = upper(trim(p_code));
  if not found then return jsonb_build_object('error','code_not_found'); end if;
  return jsonb_build_object('name', p.full_name, 'by_email', p.email is not null and p.email <> '',
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
        'test', t.name, 'session', s.name, 'mode', t.mode, 'at', a.submitted_at, 'status', a.status,
        'pct', case when t.mode <> 'survey' and a.max_score > 0 then round(greatest(a.score,0) / a.max_score * 100) end,
        'pass_pct', t.pass_pct,
        'pending', exists(select 1 from answers x join questions q on q.id = x.question_id where x.attempt_id = a.id and x.score is null and q.type in ('short','essay','file','code')),
        'cert', case when a.status = 'done' and t.mode <> 'survey' and a.max_score > 0 and a.score / a.max_score * 100 >= t.pass_pct
                      and not exists(select 1 from answers x join questions q on q.id = x.question_id where x.attempt_id = a.id and x.score is null and q.type in ('short','essay','file','code'))
                     then 'CRT-' || upper(left(replace(a.id::text,'-',''), 10)) end
      ) order by a.submitted_at desc), '[]')
      from attempts a join participants pp on pp.id = a.participant_id join sessions s on s.id = a.session_id join tests t on t.id = a.test_id
      where a.status in ('done','terminated')
        and (pp.id = p.id or (coalesce(p.email,'') <> '' and lower(pp.email) = lower(p.email)))));
end $$;
revoke execute on function public.participant_history(text) from public;
grant execute on function public.participant_history(text) to anon, authenticated;
