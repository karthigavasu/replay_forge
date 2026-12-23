import { createClient, type Provider, type Session } from '@supabase/supabase-js';
import type { Database } from './database.types';

// Vite replaces these statically during the production build. Keep the values
// in one module so the standalone login page and React workspace share the
// exact same client configuration.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';
const legacyAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';
const supabaseKey = publishableKey || legacyAnonKey;
const keySource = publishableKey ? 'publishable' : legacyAnonKey ? 'legacy anon' : 'missing';

let projectHost: string | null = null;
let configurationProblem: 'missing_url' | 'missing_key' | 'invalid_url' | 'client_initialization_failed' | null = null;
let supabase: ReturnType<typeof createClient<Database>> | null = null;

if (!supabaseUrl) {
  configurationProblem = 'missing_url';
} else if (!supabaseKey) {
  configurationProblem = 'missing_key';
} else {
  try {
    const parsedUrl = new URL(supabaseUrl);
    if ((parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') || parsedUrl.username || parsedUrl.password) {
      configurationProblem = 'invalid_url';
    } else {
      projectHost = parsedUrl.host;
      supabase = createClient<Database>(supabaseUrl, supabaseKey, {
        auth: {
          flowType: 'pkce',
          autoRefreshToken: true,
          persistSession: true,
          // Both the legacy branded sign-in page and React workspace exchange
          // callback codes explicitly so callback errors remain visible.
          detectSessionInUrl: false,
        },
      });
    }
  } catch {
    configurationProblem = 'client_initialization_failed';
  }
}

export const supabaseConfiguration = Object.freeze({
  configured: supabase !== null,
  projectHost,
  keySource,
  problem: configurationProblem,
  missingVariables: [
    ...(!supabaseUrl ? ['VITE_SUPABASE_URL'] : []),
    ...(!supabaseKey ? ['VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY)'] : []),
  ],
});

if (supabaseConfiguration.configured) {
  console.info('[ReplayForge] Supabase client initialized.', {
    projectHost: supabaseConfiguration.projectHost,
    keySource: supabaseConfiguration.keySource,
  });
} else {
  console.warn('[ReplayForge] Supabase client is unavailable.', {
    problem: supabaseConfiguration.problem,
    missingVariables: supabaseConfiguration.missingVariables,
  });
}

export { supabase };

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

