-- Authenticated users may edit their own display name, but only a trusted admin may assign roles.
REVOKE INSERT, UPDATE ON TABLE public.profiles FROM authenticated;
REVOKE INSERT (app_role), UPDATE (app_role) ON TABLE public.profiles FROM authenticated;

GRANT INSERT (id, display_name) ON TABLE public.profiles TO authenticated;
GRANT UPDATE (display_name) ON TABLE public.profiles TO authenticated;
