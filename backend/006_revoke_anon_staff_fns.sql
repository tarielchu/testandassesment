-- 006: staff-only functions are not callable without signing in
revoke execute on function public.staff_server_stats() from public, anon;
revoke execute on function public.staff_update_profile(text) from public, anon;
grant execute on function public.staff_server_stats() to authenticated;
grant execute on function public.staff_update_profile(text) to authenticated;
