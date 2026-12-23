const socialProviders = ['Google', 'GitHub'] as const;
type SocialProvider = (typeof socialProviders)[number];

function SocialMark({ provider }: { provider: SocialProvider }) {
  if (provider === 'Google') return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.7 4.7 0 0 1-2 3.1v2.5h3.2c1.9-1.8 3-4.4 3-7.4Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.2H3.1v2.6A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9l3.3-2.6Z"/><path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.9 1.6l2.9-2.9A9.7 9.7 0 0 0 12 2a10 10 0 0 0-8.9 5.5l3.3 2.6C7.2 7.8 9.4 6 12 6Z"/></svg>;
  if (provider === 'GitHub') return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .9a11.1 11.1 0 0 0-3.5 21.6c.6.1.8-.2.8-.5v-2c-3.1.7-3.8-1.3-3.8-1.3-.5-1.2-1.2-1.5-1.2-1.5-1-.7.1-.7.1-.7 1.1.1 1.7 1.1 1.7 1.1 1 1.7 2.5 1.2 3.1.9.1-.7.4-1.2.7-1.5-2.5-.3-5.1-1.2-5.1-5.5 0-1.2.4-2.1 1.1-2.9-.1-.3-.5-1.4.1-2.9 0 0 .9-.3 3 1.1a10.3 10.3 0 0 1 5.5 0c2.1-1.4 3-1.1 3-1.1.6 1.5.2 2.6.1 2.9.7.8 1.1 1.7 1.1 2.9 0 4.3-2.6 5.2-5.1 5.5.4.3.8 1 .8 2v2.9c0 .3.2.6.8.5A11.1 11.1 0 0 0 12 .9Z"/></svg>;
  if (provider === 'Facebook') return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1877F2" d="M13.5 22v-9.1h3.1l.5-3.6h-3.6V7c0-1 .3-1.7 1.8-1.7h1.9V2.1c-.3 0-1.5-.1-2.8-.1-2.8 0-4.7 1.7-4.7 4.9v2.4H6.6v3.6h3.1V22h3.8Z"/></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#0A66C2" d="M5.2 3.1A2.2 2.2 0 1 1 .8 3a2.2 2.2 0 0 1 4.4.1ZM1.1 8h4.2v13H1.1V8Zm6.8 0h4v1.8h.1c.6-1.1 2-2.2 4.1-2.2 4.4 0 5.2 2.9 5.2 6.6V21h-4.2v-6c0-1.4 0-3.3-2-3.3s-2.4 1.5-2.4 3.2V21H7.9V8Z"/></svg>;
}

export function SocialSignIn({ onProvider, loadingProvider, configured }: { onProvider: (provider: SocialProvider) => void; loadingProvider?: SocialProvider | null; configured: boolean }) {
  return <div className="social-signin" aria-label="Social sign-in providers">
    <div>{socialProviders.map(provider => <button key={provider} type="button" className={`social-button social-${provider.toLowerCase()} ripple-button`} aria-label={`Continue with ${provider}`} aria-busy={loadingProvider === provider} disabled={!!loadingProvider} onClick={() => onProvider(provider)}>
      <SocialMark provider={provider}/><span>{loadingProvider === provider ? 'Connecting…' : provider}</span>
    </button>)}</div>
    <small>{configured ? 'Secure sign-in is provided by Supabase.' : 'Add Supabase project settings to enable provider sign-in.'}</small>
  </div>;
}
