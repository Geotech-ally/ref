-- =============================================================================
-- admin_access_check.sql  (READ-ONLY: only SELECTs, changes nothing)
--
-- Run in the Supabase SQL Editor. Replace the email below with the address you
-- sign in to /admin/login with. Every row with ok = false is a reason the admin
-- workspace cannot verify access; docs/ADMIN_ACCESS.md maps each row to the
-- diagnostic code shown on the site.
-- =============================================================================
with params as (
  select 'owner@example.com'::text as admin_email          -- <-- CHANGE THIS
),
u as (
  select au.*
  from auth.users au, params p
  where lower(au.email) = lower(p.admin_email)
)
select 1 as step, 'auth user exists' as check_name,
       (select count(*) from u) = 1 as ok,
       coalesce((select id::text from u limit 1), 'no auth.users row with that email') as detail
union all
select 2, 'email confirmed, not banned, not deleted',
       coalesce((select bool_and(email_confirmed_at is not null
                                 and (banned_until is null or banned_until < now())
                                 and deleted_at is null) from u), false),
       coalesce((select 'confirmed_at=' || coalesce(email_confirmed_at::text, 'NULL') from u limit 1), '-')
union all
select 3, 'auth token columns are not NULL (hand-inserted users can break GoTrue)',
       coalesce((select bool_and(confirmation_token is not null
                                 and recovery_token is not null
                                 and email_change is not null
                                 and email_change_token_new is not null
                                 and email_change_token_current is not null) from u), false),
       'if false, see docs/ADMIN_ACCESS.md (repair B)'
union all
select 4, 'profiles row exists for that user',
       exists (select 1 from public.profiles p join u on u.id = p.id),
       'profiles.id must equal auth.users.id'
union all
select 5, 'profile role is admin or editor',
       coalesce((select p.role::text in ('admin', 'editor') from public.profiles p join u on u.id = p.id), false),
       coalesce((select p.role::text from public.profiles p join u on u.id = p.id), 'no profile')
union all
select 6, 'RLS enabled on public.profiles',
       coalesce((select c.relrowsecurity from pg_class c where c.oid = 'public.profiles'::regclass), false),
       'migration 0002_rls.sql'
union all
select 7, 'a SELECT policy exists on public.profiles',
       exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and cmd = 'SELECT'),
       coalesce((select string_agg(policyname, ', ') from pg_policies
                 where schemaname = 'public' and tablename = 'profiles' and cmd = 'SELECT'), 'none')
union all
select 8, 'is_admin() and is_staff() helper functions exist',
       to_regprocedure('public.is_admin()') is not null and to_regprocedure('public.is_staff()') is not null,
       'migration 0002_rls.sql'
union all
select 9, 'anon and authenticated can SELECT public.profiles (table privileges)',
       has_table_privilege('anon', 'public.profiles', 'SELECT') and has_table_privilege('authenticated', 'public.profiles', 'SELECT'),
       'RLS only filters rows; the role also needs the table privilege'
union all
select 10, 'number of admin profiles',
       (select count(*) from public.profiles where role = 'admin') >= 1,
       (select count(*)::text from public.profiles where role = 'admin')
order by step;
