import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

function validateSupabaseConfig(
  url: string,
  key: string
): { valid: boolean; error: string | null } {
  if (!url || !key) {
    return {
      valid: false,
      error:
        'Supabase connection details are missing. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your Secrets / environment variables.',
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return {
      valid: false,
      error:
        'VITE_SUPABASE_URL is not a valid URL. Check for typos or a duplicated "https://" prefix—it should look like https://<project-ref>.supabase.co.',
    };
  }

  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    return {
      valid: false,
      error: 'VITE_SUPABASE_URL must start with https:// (for example, https://<project-ref>.supabase.co).',
    };
  }

  if (parsedUrl.hostname === 'supabase.com' || parsedUrl.pathname.includes('/dashboard/')) {
    return {
      valid: false,
      error:
        'VITE_SUPABASE_URL appears to be a Supabase Dashboard page link instead of your Project API URL. Copy the Project URL (https://<project-ref>.supabase.co) from Settings → API.',
    };
  }

  if (key.startsWith('sb_secret_') || /service_role/i.test(key)) {
    return {
      valid: false,
      error:
        'A secret/service-role key was detected in VITE_SUPABASE_ANON_KEY. For security, remove it immediately and use only your Publishable / Anon key.',
    };
  }

  if (key.startsWith('sb_sb_')) {
    return {
      valid: false,
      error:
        'VITE_SUPABASE_ANON_KEY appears to have a duplicated "sb_" prefix. Copy the exact Publishable key starting with "sb_publishable_" (or the anon JWT key).',
    };
  }

  return { valid: true, error: null };
}

const configValidation = validateSupabaseConfig(supabaseUrl, supabaseAnonKey);

export const isSupabaseConfigured = configValidation.valid;

export const supabaseConfigError = configValidation.error;

/**
 * Reusable Supabase client configured solely with browser-safe publishable/anon credentials.
 * Uses a safe placeholder when unconfigured so the app renders a helpful setup guide
 * instead of crashing at module load time. No mock data is ever served.
 */
export const supabase: SupabaseClient = createClient(
  isSupabaseConfigured ? supabaseUrl : 'https://unconfigured.invalid',
  isSupabaseConfigured ? supabaseAnonKey : 'unconfigured-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);
