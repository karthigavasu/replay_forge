import type { SocialProviderName } from './supabase';
import { getAuthCallbackUrl, providerMap, supabase } from './supabase';

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured. Add the project URL and public key to enable authentication.');
  return supabase;
}

export function signInWithPassword(email: string, password: string) {
  return requireClient().auth.signInWithPassword({ email, password });
}

export function signUpWithPassword(email: string, password: string, fullName: string) {
  return requireClient().auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: getAuthCallbackUrl() },
  });
}

export function signInWithProvider(provider: SocialProviderName) {
  return requireClient().auth.signInWithOAuth({
    provider: providerMap[provider],
    options: { redirectTo: getAuthCallbackUrl() },
  });
}

export function requestPasswordReset(email: string) {
  return requireClient().auth.resetPasswordForEmail(email, { redirectTo: getAuthCallbackUrl() });
}

export function updatePassword(password: string) {
  return requireClient().auth.updateUser({ password });
}

export function exchangeAuthCode(code: string) {
  return requireClient().auth.exchangeCodeForSession(code);
}

export function signOut() {
  return requireClient().auth.signOut();
}
