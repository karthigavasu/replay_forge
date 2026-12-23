import { createClient, type Provider, type Session } from '@supabase/supabase-js';
import type { Database } from './database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY)?.trim();

export const supabase = supabaseUrl && supabaseKey
  ? createClient<Database>(supabaseUrl, supabaseKey, {
      auth: {
        flowType: 'pkce',
        autoRefreshToken: true,
        persistSession: true,
        // Both the legacy branded sign-in page and React workspace exchange
        // callback codes explicitly so callback errors remain visible.
        detectSessionInUrl: false,
      },
    })
  : null;

export const providerMap = {
  Google: 'google',
  GitHub: 'github',
} as const satisfies Record<string, Provider>;

export type SocialProviderName = keyof typeof providerMap;

export function getDisplayName(session: Session | null): string {
  const user = session?.user;
  const name = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.user_metadata?.user_name;
  return typeof name === 'string' && name.trim() ? name.trim() : (user?.email || 'ReplayForge user');
}

export function getAuthCallbackUrl(): string {
  return `${window.location.origin}/auth/callback`;
}

