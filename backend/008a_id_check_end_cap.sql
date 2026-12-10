-- 008a: ID check actions for proctors; session end time caps the attempt deadline
do $$
declare d text;
begin
  d := pg_get_functiondef('public.participant_login(text)'::regprocedure);
  d := replace(d, 'if t.status <> ''published'' then', 'if t.status <> ''published'' and not s.preview then');
  execute d;
  d := pg_get_functiondef('public.participant_start(text,text)'::regprocedure);
  d := replace(d, 'select * into t from tests where id = s.test_id and status = ''published'';',
                  'select * into t from tests where id = s.test_id and (status = ''published'' or s.preview);');
  d := replace(d, 'case when mins > 0 then now() + make_interval(mins => mins + p.extra_min) end,',
                  'least(case when mins > 0 then now() + make_interval(mins => mins + p.extra_min) end, s.ends_at),');
  execute d;
  d := pg_get_functiondef('public.proctor_action(uuid,text,text)'::regprocedure);
  d := replace(d, '  elsif p_action = ''fs_off'' then',
  '  elsif p_action = ''id_ok'' then
    insert into events(attempt_id, kind, detail, weight) values (a.id, ''id'', ''ზედამხედველმა დაადასტურა პირადობა'', 0);
  elsif p_action = ''id_bad'' then
    insert into events(attempt_id, kind, detail, weight) values (a.id, ''id'', ''ზედამხედველი: პირადობა არ ემთხვევა'', 40);
    update attempts set risk = least(100, risk + 40) where id = a.id;
  elsif p_action = ''fs_off'' then');
  execute d;
end $$;
