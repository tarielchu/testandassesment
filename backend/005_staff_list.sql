-- 005: staff list with e-mail and last sign-in for the users page (admin only)
create or replace function public.admin_list_staff()
returns table(user_id uuid, full_name text, role text, email text, last_sign_in_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'forbidden'; end if;
  return query
    select s.user_id, s.full_name, s.role, u.email::text, u.last_sign_in_at, s.created_at
    from staff s join auth.users u on u.id = s.user_id
    order by s.created_at;
end $$;
revoke execute on function public.admin_list_staff() from public, anon;
grant execute on function public.admin_list_staff() to authenticated;
