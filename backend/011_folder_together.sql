-- 011: test rule option "together": questions of that folder rule stay in one block when the test shuffles
-- (they are shuffled only among themselves). Patches the live participant_start in place.
do $$
declare d text;
begin
  d := pg_get_functiondef('participant_start'::regproc);
  if position('together' in d) = 0 then
    d := replace(d, 'units := units || ru;',
      'units := units || case when coalesce((r->>''together'')::boolean, false) and jsonb_array_length(ru) > 0 then jsonb_build_array((select coalesce(jsonb_agg(e), ''[]'') from jsonb_array_elements(ru) g, jsonb_array_elements(g) e)) else ru end;');
    if position('together' in d) = 0 then raise exception 'patch point not found'; end if;
    execute d;
  end if;
end $$;
