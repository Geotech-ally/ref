# Admin access: how it works and how to diagnose it

## Required environment variables

The code reads exactly two build-time variables (`src/lib/supabase.ts`):

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Project URL, `https://<ref>.supabase.co` (no trailing path) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The publishable (anon) key |

Vite inlines them **at build time**. A build without them still succeeds, but the
site then starts with Supabase unavailable (`config-missing`). In Vercel, add both
under *Project Settings → Environment Variables*, tick every environment that
builds (Production **and** Preview if you deploy previews), then **redeploy**;
changing a variable does not change an existing deployment. Never put the
`service_role` key in a `VITE_` variable.

## Flow when `/admin` opens

1. `useAuth` waits for supabase-js to restore (and, if needed, refresh) the stored session (`getSession`).
2. No session: sign-in form.
3. Session: `auth.getUser()` asks Supabase Auth to verify it. Rejected sessions (401/403/404, expired or revoked refresh token) are cleared and the visitor is sent to sign in.
4. `profiles` row for `auth.uid()` is read (`profiles are publicly readable` policy). The role must be `admin` or `editor`.
5. RLS stays the real authorization boundary for every admin query; this UI check is convenience only.

Failures at steps 1 to 4 are classified and shown with a `Diagnostic:` code, and logged to the browser console as `[Admin auth]` (code, status, upstream code, redacted message; never tokens or keys).

## Diagnostic codes

| Code | Meaning | Fix |
| --- | --- | --- |
| `config-missing` / `config-invalid` / `client-init-failed` | Build has no / a malformed Supabase URL or key | Set the two variables (above) and redeploy |
| `api-key-invalid` | Supabase rejected the key | Key and URL must come from the same project |
| `network-failure` | Browser could not reach Supabase | Project paused? Connectivity? CSP `connect-src` must allow the project host |
| `auth-service-error` | Supabase Auth returned 5xx | Run `supabase/diagnostics/admin_access_check.sql` (step 3), check Auth logs |
| `profile-table-missing` | `public.profiles` not found | Apply migrations `0001_init.sql` and `0002_rls.sql` |
| `profile-permission-denied` | RLS or privileges refuse the read | Run the diagnostics (steps 6, 7, 9); re-apply `0002_rls.sql` |
| `profile-query-failed` | Other database error | Check Supabase logs |
| `profile-missing` | Signed in, but no `profiles` row | Repair A below |
| `role-not-authorized` | Role is not admin/editor | Intended; change the role deliberately if needed |
| `session-invalid` | Stale session | Handled automatically; sign in again |

## Manual repairs (only when the diagnostics say so)

Replace the email with an account **you** control. Nothing here runs automatically.

**A. Account exists, but has no profile (diagnostic step 4 is false).** This is the only way to make an account an admin.

```sql
insert into public.profiles (id, role, full_name, email)
select id, 'admin', 'Your Name', email
from auth.users
where lower(email) = lower('owner@example.com')
on conflict (id) do nothing;
```

**B. User was inserted by hand and token columns are NULL (diagnostic step 3 is false).**

```sql
update auth.users
set confirmation_token = coalesce(confirmation_token, ''),
    recovery_token = coalesce(recovery_token, ''),
    email_change = coalesce(email_change, ''),
    email_change_token_new = coalesce(email_change_token_new, ''),
    email_change_token_current = coalesce(email_change_token_current, '')
where lower(email) = lower('owner@example.com');
```

Prefer creating the admin in *Authentication → Users → Add user* (auto-confirm), then run repair A.
