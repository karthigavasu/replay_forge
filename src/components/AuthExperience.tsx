import { FormEvent, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Repeat2, ArrowRight, Check, Eye, EyeOff, Moon, ShieldCheck, Sparkles, Sun, Volume2, VolumeX } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { requestPasswordReset, signInWithPassword, signInWithProvider, signUpWithPassword, updatePassword } from '../lib/auth';
import { supabase, type SocialProviderName } from '../lib/supabase';
import { LoginProductShowcase } from './LoginProductShowcase';
import { FuturisticLamp } from './FuturisticLamp';
import { SocialSignIn } from './SocialSignIn';
import { CursorTrail } from './CursorTrail';
import { lampThemes } from '../data/lampThemes';
import './immersive-auth.css';

type Theme='dark'|'light';
type Mode='signin'|'signup';
type Props={theme:Theme;toggleTheme:()=>void;onBack:()=>void;onDemo:()=>void;onAuthenticatedContinue:()=>void;onWalkthrough:()=>void;session:Session|null;authMessage?:string;onSignOut:()=>void;passwordRecovery?:boolean;onPasswordRecoveryComplete?:()=>void};

export function AuthExperience({theme,toggleTheme,onBack,onDemo,onAuthenticatedContinue,onWalkthrough,session,authMessage,onSignOut,passwordRecovery=false,onPasswordRecoveryComplete}:Props) {
  const [mode,setMode]=useState<Mode>('signin');
  const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState('');
  const [showPassword,setShowPassword]=useState(false),[remember,setRemember]=useState(true),[lampOn,setLampOn]=useState(false),[colour,setColour]=useState(0),[sound,setSound]=useState(false);
  const [error,setError]=useState(''),[status,setStatus]=useState(''),[loading,setLoading]=useState(false),[loadingProvider,setLoadingProvider]=useState<SocialProviderName|null>(null);
  const loadingTimer=useRef<number|null>(null);
  const palette=lampThemes[colour];
  const style={'--lamp-neon':palette.primary,'--lamp-secondary':palette.secondary,'--lamp-rgb':palette.rgb,'--lamp-gradient':palette.gradient} as CSSProperties;
  const emailError=email.length>0&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const confirmError=mode==='signup'&&confirm.length>0&&password!==confirm;
  const strength=password.length===0?0:Math.min(4,Number(password.length>=8)+Number(/[A-Z]/.test(password)&&/[a-z]/.test(password))+Number(/\d/.test(password))+Number(/[^A-Za-z0-9]/.test(password)));
  useEffect(()=>{if(authMessage)setError(authMessage)},[authMessage]);
  useEffect(()=>()=>{if(loadingTimer.current!==null)window.clearTimeout(loadingTimer.current)},[]);
  function clickSound(){if(!sound)return;try{const Audio=window.AudioContext;if(!Audio)return;const context=new Audio();const oscillator=context.createOscillator();const gain=context.createGain();oscillator.type='sine';oscillator.frequency.setValueAtTime(740,context.currentTime);oscillator.frequency.exponentialRampToValueAtTime(1120,context.currentTime+.11);gain.gain.setValueAtTime(.0001,context.currentTime);gain.gain.exponentialRampToValueAtTime(.035,context.currentTime+.012);gain.gain.exponentialRampToValueAtTime(.0001,context.currentTime+.19);oscillator.connect(gain);gain.connect(context.destination);oscillator.start();oscillator.stop(context.currentTime+.2);window.setTimeout(()=>void context.close(),260)}catch{/* Optional sound enhancement. */}}
  function activateLamp(){clickSound();if(!lampOn)setLampOn(true);else setColour(value=>(value+1)%lampThemes.length)}
  function changeMode(next:Mode){if(next===mode)return;setMode(next);setError('');setStatus('');setLoading(false);if(loadingTimer.current!==null)window.clearTimeout(loadingTimer.current)}
  async function submit(event:FormEvent){
    event.preventDefault();setError('');setStatus('');
    if(mode==='signup'&&!passwordRecovery&&!name.trim()){setError('Enter your full name.');return}
    if(!passwordRecovery&&(!email||emailError)){setError('Enter a valid email address.');return}
    if(password.length<8){setError('Use at least 8 characters for your password.');return}
    if((mode==='signup'||passwordRecovery)&&password!==confirm){setError('Your passwords do not match.');return}
    if(!supabase){setError('Supabase is not configured. Email and password sign-in is unavailable until project settings are added. Guest demo access is still available.');return}
    setLoading(true);
    try{
      if(passwordRecovery){
        const {error:authError}=await updatePassword(password);
        if(authError)throw authError;
        setStatus('Password updated. You can now continue to your workspace.');
        onPasswordRecoveryComplete?.();
      }else if(mode==='signin'){
        const {error:authError}=await signInWithPassword(email,password);
        if(authError)throw authError;
      }else{
        const {data,error:authError}=await signUpWithPassword(email,password,name.trim());
        if(authError)throw authError;
        if(!data.session)setStatus('Check your email to confirm your account.');
      }
    }catch(authError){setError(authError instanceof Error?authError.message:'Authentication could not be completed. Please try again.');}
    finally{setLoading(false);}
  }
  async function socialLogin(provider:SocialProviderName){
    setError('');setStatus('');
    if(!supabase){setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then enable this provider in Supabase Auth.');return;}
    setLoadingProvider(provider);
    try{
      const {error:authError}=await signInWithProvider(provider);
      if(authError)throw authError;
      // The SDK navigates to the provider. Keep a visible pending state until navigation.
    }catch(authError){setLoadingProvider(null);setError(authError instanceof Error?authError.message:`${provider} sign-in could not be started.`);}
  }
  async function resetPassword(){setError('');setStatus('');if(!email||emailError){setError('Enter a valid email address first.');return;}if(!supabase){setError('Supabase is not configured. Password recovery is unavailable until project settings are added.');return;}setLoading(true);try{const {error:authError}=await requestPasswordReset(email);if(authError)throw authError;setStatus('If the address is registered, a password reset link has been sent.');}catch(authError){setError(authError instanceof Error?authError.message:'Password reset could not be requested.');}finally{setLoading(false);}}
  const fullName=session?.user.user_metadata?.full_name||session?.user.user_metadata?.name||session?.user.email;
  const provider=session?.user.app_metadata?.provider;
  const providerName=provider==='linkedin_oidc'?'LinkedIn':typeof provider==='string'?provider.charAt(0).toUpperCase()+provider.slice(1):'Supabase';
  return <main className={`lamp-auth ${lampOn?'is-illuminated':'is-unlit'}`} style={style}>
    <CursorTrail/><div className="environment-atmosphere" aria-hidden="true"/><div className="environment-stars" aria-hidden="true"/>
    <header className="lamp-auth-header"><button className="lamp-brand" onClick={onBack} aria-label="ReplayForge product overview"><span className="lamp-brand-mark"><Repeat2 size={19}/></span><b>ReplayForge</b></button><p className="lamp-tagline">From vague bug report to verified fix.</p><div className="lamp-header-actions"><button className="lamp-sound-toggle" onClick={()=>setSound(value=>!value)} aria-label={sound?'Turn lamp sound off':'Turn lamp sound on'} title={sound?'Turn lamp sound off':'Turn lamp sound on'}>{sound?<Volume2 size={16}/>:<VolumeX size={16}/>}<span>SOUND {sound?'ON':'OFF'}</span></button><button className="lamp-theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme==='dark'?'light':'dark'} theme`} title={`Switch to ${theme==='dark'?'light':'dark'} theme`}>{theme==='dark'?<Sun size={15}/>:<Moon size={15}/>}</button></div></header>
    <FuturisticLamp on={lampOn} themeName={palette.name} onActivate={activateLamp}/>
    <div className="auth-composition"><LoginProductShowcase/><section className={`auth-card-layout ${mode==='signup'?'create-mode':''}`} aria-label="ReplayForge account access"><div className="auth-form-pane"><div className="auth-form-glass"><div className="auth-form-meta"><span><i/> {supabase?'SUPABASE AUTH':'AUTH SETUP REQUIRED'}</span><span>{session?'SIGNED IN':'SECURE ACCOUNT ACCESS'}</span></div><div className="auth-form-heading"><div className="auth-mini-mark"><Repeat2 size={16}/></div><p className="auth-overline">YOUR DEBUGGING WORKSPACE</p><h1>{passwordRecovery?'Set a new password':mode==='signin'?'Welcome to ReplayForge':'Create your ReplayForge account'}</h1><p>{passwordRecovery?'Choose a new password to finish account recovery.':'Turn every bug report into a verified fix.'}</p></div>
      {session&&<div className="auth-session-card"><span><ShieldCheck size={15}/> Signed in with {providerName}</span><b>{typeof fullName==='string'?fullName:'ReplayForge user'}</b><small>{session.user.email||'This provider did not share an email. Check the provider account permissions and try again if an email is required.'}</small><div><button type="button" onClick={onAuthenticatedContinue}>Open workspace</button><button type="button" onClick={onSignOut}>Sign out</button></div></div>}
      <form className="lamp-auth-form" onSubmit={submit} noValidate>
       {!passwordRecovery&&mode==='signup'&&<FloatField id="lamp-name" label="Full name" value={name} onChange={setName} autoComplete="name"/>}
       {!passwordRecovery&&<FloatField id="lamp-email" label="Email address" value={email} onChange={setEmail} autoComplete="email" type="email" invalid={emailError} error={emailError?'Enter a valid email address.':''}/>}
       <div className="auth-field-stack"><FloatField id="lamp-password" label={passwordRecovery?'New password':'Password'} value={password} onChange={setPassword} autoComplete={mode==='signin'&&!passwordRecovery?'current-password':'new-password'} type={showPassword?'text':'password'} trailing={<button className="password-eye" type="button" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword?'Hide password':'Show password'}>{showPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button>}/>{password&&<div className="password-meter" aria-label={`Password strength ${strength} of 4`}><div>{[1,2,3,4].map(level=><i key={level} className={strength>=level?'filled':''}/>)}</div><span className={strength<2?'weak':strength<4?'medium':'strong'}>{strength<2?'Needs more strength':strength<4?'Good strength':'Strong password'}</span></div>}</div>
       {(mode==='signup'||passwordRecovery)&&<FloatField id="lamp-confirm" label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" type={showPassword?'text':'password'} invalid={confirmError} error={confirmError?'Passwords do not match.':''}/>}
       {mode==='signin'&&!passwordRecovery&&<div className="lamp-auth-options"><label className="lamp-remember"><input type="checkbox" checked={remember} onChange={event=>setRemember(event.target.checked)}/><span><Check size={11}/></span>Remember me</label><button type="button" onClick={resetPassword}>Forgot password?</button></div>}
       {error&&<p className="lamp-form-message error" role="alert">{error}</p>}{status&&<p className="lamp-form-message success" role="status">{status}</p>}
       <button className="lamp-submit ripple-button" type="submit" disabled={loading}>{loading?<><i className="submit-spinner"/>{passwordRecovery?'Updating password…':mode==='signin'?'Signing in…':'Creating account…'}</>:<>{passwordRecovery?'Update password':mode==='signin'?'Sign In':'Create Account'}<ArrowRight size={16}/></>}</button>
      </form>{!passwordRecovery&&<><div className="lamp-form-divider"><span/>OR CONTINUE WITH<span/></div><SocialSignIn onProvider={socialLogin} loadingProvider={loadingProvider} configured={!!supabase}/></>}<div className="lamp-guest-row"><span><ShieldCheck size={13}/> Guest demo is always available</span><button className="lamp-guest-button ripple-button" onClick={onDemo}><Sparkles size={14}/> Continue as Guest</button></div><div className="mobile-mode-switch">{mode==='signin'?"New to ReplayForge?":"Already have an account?"}<button onClick={()=>changeMode(mode==='signin'?'signup':'signin')}>{mode==='signin'?'Create Account':'Sign In'}</button></div></div></div>
     <aside className="auth-welcome-panel"><div className="welcome-graphic"><div className="welcome-rings"><i/><i/><i/></div><div className="welcome-core"><Repeat2 size={25}/></div><span className="welcome-dot dot-one"/><span className="welcome-dot dot-two"/><span className="welcome-dot dot-three"/></div><div className="welcome-copy" key={mode}><span className="auth-overline">REPLAYFORGE ACCESS</span><h2>{mode==='signin'?'Welcome Back!':'Create Your Account!'}</h2><p>{mode==='signin'?'Bring every report, replay and repair into one clear investigation.':'Start making your bug handoffs easier to reproduce and verify.'}</p><div className="welcome-divider"/><p className="welcome-switch-copy">{mode==='signin'?"Don't have an account yet?":"Already part of ReplayForge?"}</p><button className="welcome-mode-button ripple-button" onClick={()=>changeMode(mode==='signin'?'signup':'signin')}>{mode==='signin'?'Create Account':'Sign In'}<ArrowRight size={15}/></button></div><span className="welcome-demo-note">{supabase?'SUPABASE AUTHENTICATION':'GUEST DEMO · AUTH PROVIDERS REQUIRE SETUP'}</span></aside>
    </section></div>
    <div className="lamp-auth-foot"><span>ReplayForge · from vague bug report to verified fix.</span><button onClick={onWalkthrough}><Sparkles size={13}/> Open the voice-guided demo</button></div>
  </main>;
}

function FloatField({id,label,value,onChange,autoComplete,type='text',invalid=false,error='',trailing}:{id:string;label:string;value:string;onChange:(value:string)=>void;autoComplete:string;type?:string;invalid?:boolean;error?:string;trailing?:ReactNode}){
 return <div className="auth-field-stack"><label className={`lamp-float-field ${value?'has-value':''} ${invalid?'invalid':''}`} htmlFor={id}><input id={id} name={id} type={type} autoComplete={autoComplete} value={value} onChange={event=>onChange(event.target.value)} placeholder=" " aria-invalid={invalid}/><span>{label}</span>{trailing}<i className="field-underline"/></label>{error&&<small className="field-error" role="alert">{error}</small>}</div>;
}
