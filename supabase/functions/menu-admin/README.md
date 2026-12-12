# Menu admin function setup

The admin access code and session signing key must be Supabase Edge Function secrets; never add either value to the website bundle or repository.

1. Apply `supabase/migrations/20261212233000_add_menu_admin_login_rate_limit.sql` in the Supabase SQL Editor after the existing menu migration.
2. Set `ADMIN_ACCESS_CODE` to the chosen shared code, `MENU_ADMIN_SESSION_SECRET` to a random value of at least 32 characters, and `ALLOWED_ORIGINS` to the exact deployed site origin(s), comma-separated. For example, with the Supabase CLI: `supabase secrets set ADMIN_ACCESS_CODE='<chosen-code>' MENU_ADMIN_SESSION_SECRET='<random-secret>' ALLOWED_ORIGINS='https://m6-fxd.github.io'`.
3. Deploy this function with `supabase functions deploy menu-admin`.

The function creates one-hour signed admin sessions, limits failed login attempts to five per IP per 15 minutes, and uses the service role only inside the function to load and publish menu data.
