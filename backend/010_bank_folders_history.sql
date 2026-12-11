-- 010: folder archive + folder history + staff names for history authors
alter table folders add column if not exists archived boolean not null default false;
alter table folders add column if not exists updated_by uuid;

create table if not exists folder_history (
  id bigserial primary key,
  folder_id uuid references folders(id) on delete cascade,
  snapshot jsonb not null,
  changed_by uuid,
  changed_at timestamptz not null default now()
);
alter table folder_history enable row level security;
create policy fh_r on folder_history for select using (is_staff('author'));
create policy fh_i on folder_history for insert with check (is_staff('author'));

-- names of staff, so history can show who changed what (authors can't read the staff table)
create or replace function staff_names() returns table(user_id uuid, full_name text)
language sql stable security definer set search_path=public as
$$ select s.user_id, s.full_name from staff s where is_staff('author','proctor','grader') $$;
revoke execute on function staff_names() from public, anon;
grant execute on function staff_names() to authenticated;
