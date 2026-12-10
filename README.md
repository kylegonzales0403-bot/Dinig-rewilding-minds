# Dinig-rewilding-minds

## Local development

Install dependencies with `npm install`, then start the Vite development server with `npm run dev`.

## Hosting readiness

DINIG can be built as a static Vite site with `npm run build`; publish the generated `dist/` directory on a static host such as Vercel or Netlify. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build-time environment variables and apply the required SQL migrations to the production Supabase project. Never put a Supabase service-role key in the browser or a `VITE_` variable.

The app is not ready for real employee data until all Supabase migrations are applied and production roles are assigned through a trusted administrative process. Employees create real accounts through the app's sign-up form using their work email; the employee/grievance migration creates their Employee profile automatically, including when email confirmation is required. Assign HR Coordinator, HR Manager, or Management only through a trusted Supabase admin workflow; the profile role-lock migration prevents users from changing their own role. Employees can see their own account-linked employee file and grievances. Coordinators can read employee records and work only grievances assigned to them; they cannot edit employee records, reassign cases, or see unassigned grievances. Managers can maintain employee records, assign cases, and oversee all grievances. Management receives aggregate reporting only. Suggestions are stored without an account ID, but message content may identify the submitter; avoid including identifying details. Verify every table's row-level policies before opening access to employees.