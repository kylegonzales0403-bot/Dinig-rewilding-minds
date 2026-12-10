# Dinig-rewilding-minds

## Local development

Install dependencies with `npm install`, then start the Vite development server with `npm run dev`.

## Hosting readiness

DINIG can be built as a static Vite site with `npm run build`; publish the generated `dist/` directory on a static host such as Vercel or Netlify. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build-time environment variables and apply the required SQL migrations to the production Supabase project. Never put a Supabase service-role key in the browser or a `VITE_` variable.

The app is not ready for real employee data until the role-lock migration is applied and production roles are assigned through a trusted administrative process. New signups default to Coordinator; assign Manager or Management only through a trusted Supabase admin workflow. Existing databases remain unsafe until the migration is applied, because row-level policies rely on `profiles.app_role`. Verify every table's row-level policies before opening access to employees.