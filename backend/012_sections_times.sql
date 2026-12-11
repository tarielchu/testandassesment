-- 012: own time per section (rules[i].minutes, falls back to tests.section_min) + time spent per question
create or replace function sec_min(t tests, i int) returns int language sql immutable as
$$ select coalesce(nullif((t.rules->i->>'minutes')::int, 0), t.section_min) $$;
create or replace function sec_total(t tests) returns int language sql immutable as
$$ select coalesce(sum(coalesce(nullif((r->>'minutes')::int, 0), t.section_min)), 0)::int from jsonb_array_elements(t.rules) r $$;

do $$
declare d text; f text;
begin
  foreach f in array array['participant_start','participant_login'] loop
    d := pg_get_functiondef(f::regproc);
    d := replace(d, 't.section_min * jsonb_array_length(t.rules)', 'sec_total(t)');
    d := replace(d, 'now() + make_interval(mins => t.section_min)', 'now() + make_interval(mins => sec_min(t, 0))');
    execute d;
  end loop;
  d := pg_get_functiondef('participant_next_section'::regproc);
  d := replace(d, 'make_interval(mins => t.section_min)', 'make_interval(mins => sec_min(t, a.current_section + 1))');
  execute d;
end $$;

alter table attempts add column if not exists qtimes jsonb not null default '{}';
-- client reports seconds spent on each question since the last report; they are added up
create or replace function participant_qtime(p_token uuid, p_times jsonb) returns void
language plpgsql security definer set search_path=public as $$
declare a attempts; k text; v text; cur jsonb;
begin
  a := att_by_token(p_token); if a.id is null or a.status not in ('run','paused') then return; end if;
  cur := a.qtimes;
  for k, v in select * from jsonb_each_text(p_times) loop
    if k::uuid = any(a.question_ids) and v ~ '^\d+$' and v::int between 0 and 36000 then
      cur := cur || jsonb_build_object(k, coalesce((cur->>k)::int, 0) + v::int);
    end if;
  end loop;
  update attempts set qtimes = cur where id = a.id;
end $$;
grant execute on function participant_qtime(uuid, jsonb) to anon, authenticated;
