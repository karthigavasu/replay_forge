import { exchangeAuthCode, requestPasswordReset, signInWithPassword, signInWithProvider, signUpWithPassword, updatePassword } from './lib/auth';
import { providerMap, supabase, type SocialProviderName } from './lib/supabase';
import dashboardOverviewImage from '../demo-assets/01-dashboard-overview.png';
import savedInvestigationImage from '../demo-assets/02-saved-investigation-901B637F.png';
import investigationSubmissionImage from '../demo-assets/03-investigation-submission.png';
import workflowDemoVideo from '../demo-assets/ReplayForge-workflow-demo.webm';
import workflowNarration from '../demo-assets/replayforge-workflow-narration.wav';
import workflowCaptions from '../demo-assets/replayforge-workflow-captions.vtt?no-inline';

const $ = <T extends HTMLElement>(selector: string, root: ParentNode = document) => root.querySelector<T>(selector);
const $$ = <T extends HTMLElement>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<T>(selector)];
type ProviderName = SocialProviderName;
const providerNames = Object.keys(providerMap) as ProviderName[];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
let passwordRecovery = false;
let recoveryCallbackSeen = false;

function message(form: HTMLFormElement, text: string, kind: 'error' | 'status' = 'status') {
  const output = $('.msg', form);
  if (output) {
    output.textContent = text;
    output.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  }
}
function clearErrors(form: HTMLFormElement) {
  form.querySelectorAll<HTMLElement>('.f').forEach(field => {
    field.classList.remove('bad');
    const error = $('.err', field);
    if (error) error.textContent = '';
  });
  message(form, '');
}
function markBad(input: HTMLInputElement, text: string) {
  const field = input.closest<HTMLElement>('.f');
  field?.classList.remove('bad');
  if (field) void field.offsetWidth;
  field?.classList.add('bad');
  const error = field && $('.err', field);
  if (error) error.textContent = text;
}
function formFor(providerButton: HTMLButtonElement) {
  return providerButton.closest<HTMLFormElement>('form');
}
function providerName(button: HTMLButtonElement): ProviderName | null {
  const label = button.getAttribute('aria-label') || '';
  return providerNames.find(name => label.endsWith(name)) || null;
}
function showRecoveryForm(form: HTMLFormElement) {
  passwordRecovery = true;
  const emailField = $('#e1', form)?.closest<HTMLElement>('.f');
  if (emailField) emailField.hidden = true;
  const password = $('#p1', form) as HTMLInputElement|null;
  if (password) {
    password.value = '';
    password.autocomplete = 'new-password';
    const label = $('label', password.parentElement!);
    if (label) label.textContent = 'New password';
    const confirm = document.createElement('div');
    confirm.className = 'f';
    confirm.innerHTML = '<input id="recovery-confirm" type="password" placeholder=" " autocomplete="new-password"><label for="recovery-confirm">Confirm new password</label><span class="err"></span>';
    password.parentElement?.insertAdjacentElement('afterend', confirm);
  }
  const heading = $('h1', form);
  if (heading) heading.textContent = 'Set a new password';
  const subtitle = $('.sub', form);
  if (subtitle) subtitle.textContent = 'Choose a new password to finish recovering your account.';
  const submit = $('.go', form) as HTMLButtonElement|null;
  if (submit) submit.textContent = 'Update password';
  const social = $('.soc', form);
  if (social) social.hidden = true;
  const divider = $('.or', form);
  if (divider) divider.hidden = true;
  message(form, 'Password reset link verified. Choose a new password.');
}

for (const form of [$('#fin') as HTMLFormElement|null, $('#fup') as HTMLFormElement|null]) {
  if (!form) continue;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    clearErrors(form);
    const email = $('input[type="email"]', form) as HTMLInputElement|null;
    const password = $('input[type="password"]:not(#recovery-confirm)', form) as HTMLInputElement|null;
    const fullName = $('#n2', form) as HTMLInputElement|null;
    const confirmation = $('#recovery-confirm', form) as HTMLInputElement|null;
    if (!passwordRecovery && fullName && fullName.value.trim().length < 2) markBad(fullName, 'Enter your full name.');
    if (!passwordRecovery && (!email || !emailPattern.test(email.value.trim()))) {
      if (email) markBad(email, 'Enter a valid email like name@example.com.');
    }
    if (!password || password.value.length < 8) {
      if (password) markBad(password, 'Use at least 8 characters.');
    }
    if (confirmation && password?.value !== confirmation.value) markBad(confirmation, 'Passwords do not match.');
    const invalid = !!form.querySelector('.f.bad');
    if (invalid) return;
    if (!supabase) {
      message(form, 'Supabase is not configured. Add the project URL and public key to .env.local to enable account authentication.', 'error');
      return;
    }
    const button = $('.go', form) as HTMLButtonElement|null;
    button?.classList.add('ld');
    if (button) button.disabled = true;
    try {
      if (passwordRecovery) {
        const { error } = await updatePassword(password!.value);
        if (error) throw error;
        message(form, 'Password updated. Opening your ReplayForge workspace…');
        window.location.assign('/workspace.html');
      } else if (form.id === 'fin') {
        const { error } = await signInWithPassword(email!.value.trim(), password!.value);
        if (error) throw error;
      } else {
        const { data, error } = await signUpWithPassword(email!.value.trim(), password!.value, fullName!.value.trim());
        if (error) throw error;
        if (!data.session) message(form, 'Check your email to confirm your account before signing in.');
      }
    } catch (error) {
      message(form, error instanceof Error ? error.message : 'Authentication could not be completed. Please try again.', 'error');
    } finally {
      button?.classList.remove('ld');
      if (button) button.disabled = false;
    }
  }, true);
}

$$<HTMLButtonElement>('.soc button').forEach(button => button.addEventListener('click', async event => {
  event.preventDefault();
  event.stopImmediatePropagation();
  const form = formFor(button);
  const provider = providerName(button);
  if (!form || !provider) return;
  if (!supabase) {
    message(form, 'Supabase is not configured. Add project settings and enable this provider to sign in.', 'error');
    return;
  }
  button.disabled = true;
  message(form, `Connecting to ${provider}…`);
  try {
    const { error } = await signInWithProvider(provider);
    if (error) throw error;
  } catch (error) {
    button.disabled = false;
    message(form, error instanceof Error ? error.message : `${provider} authorization could not be started.`, 'error');
  }
}, true));

$('#fg')?.addEventListener('click', async event => {
  event.preventDefault();
  event.stopImmediatePropagation();
  const form = $('#fin') as HTMLFormElement|null;
  const email = $('#e1') as HTMLInputElement|null;
  if (!form || !email) return;
  if (!emailPattern.test(email.value.trim())) {
    markBad(email, 'Enter your email address first.');
    message(form, 'Enter a valid email address to request a reset link.', 'error');
    return;
  }
  if (!supabase) {
    message(form, 'Supabase is not configured. Password recovery is unavailable until project settings are added.', 'error');
    return;
  }
  const resetButton = $('#fg') as HTMLButtonElement|null;
  if (resetButton) resetButton.disabled = true;
  message(form, 'Sending a password reset link…');
  try {
    const { error } = await requestPasswordReset(email.value.trim());
    if (error) throw error;
    message(form, 'If an account exists for that email, a password reset link has been sent.');
  } catch (error) {
    message(form, error instanceof Error ? error.message : 'Password reset could not be requested.', 'error');
  } finally {
    if (resetButton) resetButton.disabled = false;
  }
}, true);

if (window.location.pathname === '/auth/callback') {
  const errorText = new URLSearchParams(window.location.search).get('error_description') || new URLSearchParams(window.location.search).get('error');
  if (errorText) {
    const signInForm = $('#fin') as HTMLFormElement|null;
    if (signInForm) message(signInForm, errorText.replace(/\+/g, ' '), 'error');
  }
  const code = new URLSearchParams(window.location.search).get('code');
  if (code && supabase) {
    void exchangeAuthCode(code).then(({ error }) => {
      if (error) {
        const signInForm = $('#fin') as HTMLFormElement|null;
        if (signInForm) message(signInForm, error.message, 'error');
      }
      window.history.replaceState({}, '', '/');
    });
  } else {
    window.history.replaceState({}, '', '/');
  }
}

if (supabase) {
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') {
      passwordRecovery = true;
      recoveryCallbackSeen = true;
      const form = $('#fin') as HTMLFormElement|null;
      if (form) showRecoveryForm(form);
      return;
    }
    if (session && !passwordRecovery && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
      window.location.assign('/workspace.html');
    }
  });
  void supabase.auth.getSession().then(({ data, error }) => {
    if (error) {
      const signInForm = $('#fin') as HTMLFormElement|null;
      if (signInForm) message(signInForm, error.message, 'error');
    }
    else if (data.session && !passwordRecovery && !recoveryCallbackSeen) window.location.replace('/workspace.html');
  });
}


// The existing standalone login route serves the screenshot gallery and keeps
// the locally generated narration synchronized with its original WebM footage.
const galleryAssets = {
  dashboard: dashboardOverviewImage,
  saved: savedInvestigationImage,
  submission: investigationSubmissionImage,
} as const;
for (const [key, src] of Object.entries(galleryAssets)) {
  const image = document.querySelector<HTMLImageElement>(`[data-demo-image="${key}"]`);
  const link = document.querySelector<HTMLAnchorElement>(`[data-demo-link="${key}"]`);
  if (image) image.src = src;
  if (link) link.href = src;
}
const workflowVideo = document.querySelector<HTMLVideoElement>('#workflow-video');
const narration = document.querySelector<HTMLAudioElement>('#workflow-narration');
const narrationError = document.querySelector<HTMLElement>('#workflow-audio-error');
if (workflowVideo && narration) {
  const source = workflowVideo.querySelector<HTMLSourceElement>('source[data-workflow-video]');
  const track = workflowVideo.querySelector<HTMLTrackElement>('track[data-workflow-captions]');
  if (source) source.src = workflowDemoVideo;
  if (track) track.src = workflowCaptions;
  narration.src = workflowNarration;
  workflowVideo.load();
  narration.load();
  const copyTime = () => {
    if (Number.isFinite(narration.duration)) narration.currentTime = Math.min(workflowVideo.currentTime, narration.duration);
  };
  const startNarration = () => {
    const start = () => {
      if (workflowVideo.paused) return;
      copyTime();
      narration.volume = workflowVideo.muted ? 0 : workflowVideo.volume;
      void narration.play().catch(() => {
        if (narrationError) {
          narrationError.hidden = false;
          narrationError.textContent = 'Narration could not start. Press play to try again.';
        }
      });
    };
    if (narration.readyState >= 2) start();
    else narration.addEventListener('canplay', start, { once: true });
  };
  workflowVideo.addEventListener('play', startNarration);
  workflowVideo.addEventListener('pause', () => narration.pause());
  workflowVideo.addEventListener('seeking', copyTime);
  workflowVideo.addEventListener('timeupdate', () => {
    if (workflowVideo.currentTime < (narration.duration || 0) && Math.abs(narration.currentTime - workflowVideo.currentTime) > 0.28) copyTime();
    narration.volume = workflowVideo.muted ? 0 : workflowVideo.volume;
  });
  workflowVideo.addEventListener('volumechange', () => { narration.volume = workflowVideo.muted ? 0 : workflowVideo.volume; });
  workflowVideo.addEventListener('ended', () => narration.pause());
}

