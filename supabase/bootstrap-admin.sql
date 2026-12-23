-- Run once in the Supabase SQL Editor after replacing the UUID below with the
-- intended administrator's auth.users.id. Never grant this role from the client.
begin;

do $$
declare
  target_user_id uuid := '00000000-0000-0000-0000-000000000000';
begin
  if target_user_id = '00000000-0000-0000-0000-000000000000'::uuid then
    raise exception 'Replace the placeholder UUID before running this script.';
  end if;

  if not exists (select 1 from auth.users where id = target_user_id) then
    raise exception 'No auth.users row exists for the supplied UUID.';
  end if;

  insert into public.user_roles (user_id, role)
  values (target_user_id, 'admin')
  on conflict (user_id) do update set role = excluded.role;
end;
$$;

commit;
