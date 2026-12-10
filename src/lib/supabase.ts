import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
) as string | undefined;

// When keys are missing (local dev before provisioning), the app runs in demo mode
// with browser-local accounts instead of crashing.
export const supabase: SupabaseClient | null = url && anon ? createClient(url, anon) : null;
export const hasSupabase = supabase !== null;
