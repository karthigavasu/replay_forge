import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, AudioLines, BadgeCheck, Bell, Bug, Check, ChevronDown, ChevronLeft, ChevronRight, CirclePlay, Code2, Copy, ExternalLink, FileCode2, FileText, FlaskConical, GitBranch, Image, Layers3, Menu, Moon, Pause, Play, RefreshCw, Search, Settings2, ShieldCheck, Sparkles, Sun, Terminal, Timer, WandSparkles, X } from 'lucide-react';
import { InvestigationCard } from './components/Investigation';
import { AuthExperience } from './components/AuthExperience';
import { InteractiveWalkthrough } from './components/InteractiveWalkthrough';
import { Sidebar, type Page } from './components/Sidebar';
import { demoInvestigation } from './data/investigation';
import { exchangeAuthCode, signOut as signOutAuth } from './lib/auth';
import { createInvestigation, ensureUserWorkspace, getWorkspaceMetrics, listInvestigations, listWorkspacePageRecords, type BrowserReplayResult, type WorkspaceDataPage, type WorkspaceMetrics, type WorkspacePageRecord } from './lib/workspace-data';
import type { AiDiagnosis, BrowserReplay, EvidenceArtifact, FixSuggestion, Investigation, TestRun } from './lib/database.types';
import { getDisplayName, supabase } from './lib/supabase';

type Theme = 'dark' | 'light';
type Route = 'landing' | 'auth' | 'walkthrough' | 'workspace';

function getInitialTheme(): Theme {
  try { const saved = localStorage.getItem('replayforge-theme'); if (saved === 'dark' || saved === 'light') return saved; } catch { /* storage can be disabled */ }
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}
const navItems: { name: Page; icon: typeof Activity }[] = [
  { name: 'Overview', icon: Activity }, { name: 'Investigations', icon: Bug }, { name: 'Browser Replay', icon: CirclePlay },
  { name: 'Test Runs', icon: FlaskConical }, { name: 'Fix Suggestions', icon: WandSparkles }, { name: 'Evidence History', icon: Layers3 }, { name: 'Settings', icon: Settings2 },
];

export default function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [route, setRoute] = useState<Route>(() => window.location.pathname === '/workspace.html' ? 'workspace' : 'auth');
  const [page, setPage] = useState<Page>('Overview');
  const [report, setReport] = useState(demoInvestigation.report);
  const [toast, setToast] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const [demoSession, setDemoSession] = useState(false);
  const [session, setSession] = useState<Session|null>(null);
  const [authMessage, setAuthMessage] = useState('');
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [workspaceId, setWorkspaceId] = useState<string|null>(null);
  const [investigations, setInvestigations] = useState<Investigation[]>([]);
  const [workspaceMetrics, setWorkspaceMetrics] = useState<WorkspaceMetrics|null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('replayforge-theme', theme); } catch { /* session still works without storage */ }
  }, [theme]);
  useEffect(() => {
    let mounted = true;
    const callbackPath = window.location.pathname === '/auth/callback';
    const client = supabase;
    if (!client) {
      setAuthInitialized(true);
      if (callbackPath) setAuthMessage('Supabase is not configured. Add the project URL and public key, then retry sign-in.');
      if (callbackPath || window.location.pathname === '/workspace.html') window.location.replace('/');
      return;
    }
    let recoveryCallback = false;
    const { data: { subscription } } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') {
        recoveryCallback = true;
        setPasswordRecovery(true);
        setRoute('auth');
      }
      if (nextSession) {
        setDemoSession(false);
        if (event !== 'PASSWORD_RECOVERY') setRoute('workspace');
      } else if (event === 'SIGNED_OUT') {
        setDemoSession(false);
      }
    });
    const initialize = async () => {
      if (callbackPath) {
        const params = new URLSearchParams(window.location.search);
        const callbackError = params.get('error_description') || params.get('error');
        const code = params.get('code');
        if (callbackError) setAuthMessage(callbackError.replace(/\+/g, ' '));
        else if (code) {
          const { error } = await exchangeAuthCode(code);
          if (error) setAuthMessage(error.message);
        } else setAuthMessage('The provider did not return an authorization code. You can retry or continue as guest.');
        window.history.replaceState({}, '', '/');
      }
      const { data, error } = await client.auth.getSession();
      if (!mounted) return;
      if (error) setAuthMessage(error.message);
      setSession(data.session);
      if (window.location.pathname === '/workspace.html' && !data.session) {
        window.location.replace('/');
        return;
      }
      setAuthInitialized(true);
      if (data.session) {
        setDemoSession(false);
        if (!recoveryCallback) setRoute('workspace');
      }
    };
    void initialize();
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    let active = true;
    if (!session) {
      setWorkspaceId(null);
      setInvestigations([]);
      setWorkspaceMetrics(null);
      setWorkspaceError('');
      setWorkspaceLoading(false);
      return () => { active = false; };
    }
    setWorkspaceLoading(true);
    setWorkspaceError('');
    void (async () => {
      try {
        const workspace = await ensureUserWorkspace(session.user);
        if (!active) return;
        setWorkspaceId(workspace.id);
        const [items, metrics] = await Promise.all([listInvestigations(workspace.id), getWorkspaceMetrics(workspace.id)]);
        if (!active) return;
        setInvestigations(items);
        setWorkspaceMetrics(metrics);
      } catch (error) {
        if (active) setWorkspaceError(error instanceof Error ? error.message : 'Workspace data could not be loaded.');
      } finally {
        if (active) setWorkspaceLoading(false);
      }
    })();
    return () => { active = false; };
  }, [session]);
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 3200); };
  const toggleTheme = () => setTheme(value => value === 'dark' ? 'light' : 'dark');
  const enterDemo = () => { setDemoSession(true); setPage('Overview'); setRoute('workspace'); setMobileNav(false); };
  const enterAuthenticated = () => { setDemoSession(false); setPage('Overview'); setRoute('workspace'); setMobileNav(false); };
  const signOut = async () => {
    if (supabase) {
      const { error } = await signOutAuth();
      if (error) { notify(error.message); return; }
    }
    setSession(null); setDemoSession(false); setRoute('auth'); setPage('Overview');
    if (window.location.pathname === '/workspace.html') { window.location.replace('/'); return; }
    if (window.location.pathname !== '/') window.history.replaceState({}, '', '/');
  };
  const finishPasswordRecovery = () => { setPasswordRecovery(false); setAuthMessage(''); };
  const nav = (next: Page) => { setPage(next); setMobileNav(false); };
  const refreshWorkspaceData = async (id = workspaceId) => {
    if (!id) return;
    setWorkspaceLoading(true);
    setWorkspaceError('');
    try {
      const [items, metrics] = await Promise.all([listInvestigations(id), getWorkspaceMetrics(id)]);
      setInvestigations(items);
      setWorkspaceMetrics(metrics);
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : 'Workspace data could not be refreshed.');
    } finally {
      setWorkspaceLoading(false);
    }
  };
  const saveInvestigation = async (reportText: string, websiteUrl: string, repositoryUrl: string) => {
    if (!session || !workspaceId) throw new Error('Your workspace is still loading. Try again in a moment.');
    if (!supabase) throw new Error('Supabase is not configured.');
    const cleanReport = reportText.trim();
    const cleanWebsiteUrl = websiteUrl.trim();
    const cleanRepositoryUrl = repositoryUrl.trim() || null;
    if (!cleanReport) throw new Error('Enter a bug description before starting the investigation.');
    let parsedWebsiteUrl: URL;
    try { parsedWebsiteUrl = new URL(cleanWebsiteUrl); }
    catch { throw new Error('Enter a valid website URL.'); }
    if (!['http:', 'https:'].includes(parsedWebsiteUrl.protocol)) throw new Error('Enter a valid http:// or https:// website URL.');
    if (cleanRepositoryUrl) {
      try {
        const parsedRepositoryUrl = new URL(cleanRepositoryUrl);
        const repositoryPath = parsedRepositoryUrl.pathname.split('/').filter(Boolean);
        if (parsedRepositoryUrl.protocol !== 'https:' || parsedRepositoryUrl.hostname.toLowerCase() !== 'github.com' || parsedRepositoryUrl.username || parsedRepositoryUrl.password || repositoryPath.length < 2) throw new Error();
      } catch { throw new Error('Enter a valid https://github.com/owner/repository URL.'); }
    }
    const details = `Website: ${cleanWebsiteUrl}\n\nBug report:\n${cleanReport}`;
    const investigation = await createInvestigation(workspaceId, session.user.id, details, cleanRepositoryUrl);
    const { data, error } = await supabase.functions.invoke('run-investigation', { body: { workspace_id: workspaceId, investigation_id: investigation.id, target_url: cleanWebsiteUrl } });
    await refreshWorkspaceData(workspaceId);
    if (error) throw new Error(`Investigation saved, but the real browser run did not complete: ${error.message}`);
    if (data?.error) throw new Error(`Investigation saved, but the real browser run did not complete: ${data.error}`);
    return 'Investigation saved and real browser testing completed. Open Browser Replay to review persisted results.';
  };
  useEffect(() => {
    if (authInitialized && route === 'workspace' && !session && !demoSession) {
      if (window.location.pathname === '/workspace.html') window.location.replace('/');
      else setRoute('auth');
    }
  }, [route, session, demoSession, authInitialized]);
  if (window.location.pathname === '/workspace.html' && !authInitialized) {
    return <main role="status" aria-live="polite" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text, #eef0ff)', background: 'var(--bg, #0b0d16)', fontFamily: 'inherit' }}>Checking your ReplayForge session…</main>;
  }
  return <div className="app-root">
    {route === 'landing' && <Landing theme={theme} toggleTheme={toggleTheme} onTry={enterDemo} onSignIn={() => setRoute('auth')}/>}
    {route === 'auth' && <AuthExperience theme={theme} toggleTheme={toggleTheme} onBack={() => setRoute('landing')} onDemo={enterDemo} onAuthenticatedContinue={enterAuthenticated} onWalkthrough={() => setRoute('walkthrough')} session={session} authMessage={authMessage} onSignOut={signOut} passwordRecovery={passwordRecovery} onPasswordRecoveryComplete={finishPasswordRecovery}/>}
    {route === 'walkthrough' && <InteractiveWalkthrough theme={theme} toggleTheme={toggleTheme} onBack={() => setRoute('auth')} onOpenWorkspace={enterDemo}/>}
    {route === 'workspace' && <div className="workspace-layout">
      <Sidebar page={page} onNavigate={nav} mobileOpen={mobileNav} onClose={() => setMobileNav(false)} theme={theme} onToggleTheme={toggleTheme} onExit={session?signOut:()=>setRoute('landing')} onSignOut={signOut} userName={session?getDisplayName(session):'Jordan Davis'} userEmail={session?.user.email||null} authenticated={!!session} investigationCount={session?workspaceMetrics?.investigations:undefined}/>
      {mobileNav && <button className="nav-scrim" aria-label="Close menu" onClick={() => setMobileNav(false)}/>}
      <main className="workspace-main"><header className="workspace-topbar"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={19}/></button><div className="crumb"><span>ReplayForge Workspace</span><ChevronRight size={14}/><b>{page}</b></div><div className="topbar-right"><span className="demo-chip"><span/> {session?'WORKSPACE DATA':'PREVIEW MODE'}</span><button className="icon-quiet" aria-label="Search" onClick={() => notify('Search is a visual preview in this demo.')}><Search size={17}/></button><button className="icon-quiet notification-button" aria-label="Notifications" onClick={() => notify('You’re all caught up.')}><Bell size={17}/><i/></button><span className="topbar-separator"/><button className="user-chip" onClick={() => nav('Settings')} aria-label="Account settings">{(session ? getDisplayName(session) : 'Karthiga').trim().charAt(0).toUpperCase() || 'U'}</button></div></header>
        {page === 'Overview' && (session ? <LiveOverview investigations={investigations} metrics={workspaceMetrics} loading={workspaceLoading} error={workspaceError} onCreate={saveInvestigation} onRetry={() => void refreshWorkspaceData()} onOpen={() => nav('Investigations')}/> : <Overview report={report} setReport={setReport} notify={notify} onOpen={() => nav('Investigations')}/>)}
        {page === 'Investigations' && (session ? <PersistedInvestigations items={investigations} loading={workspaceLoading} error={workspaceError} onRetry={() => void refreshWorkspaceData()} onOpenOverview={() => nav('Overview')}/> : <InvestigationDemo notify={notify} onNavigate={nav}/>)}
        {page === 'Browser Replay' && (session?<DatabaseRecordsPage page={page} workspaceId={workspaceId} workspaceLoading={workspaceLoading} workspaceError={workspaceError}/>:<ReplayPage notify={notify}/>)}
        {page === 'Test Runs' && (session?<DatabaseRecordsPage page={page} workspaceId={workspaceId} workspaceLoading={workspaceLoading} workspaceError={workspaceError}/>:<TestRuns/>)}
        {page === 'Fix Suggestions' && (session?<DatabaseRecordsPage page={page} workspaceId={workspaceId} workspaceLoading={workspaceLoading} workspaceError={workspaceError}/>:<FixPage notify={notify}/>)}
        {page === 'Evidence History' && (session?<DatabaseRecordsPage page={page} workspaceId={workspaceId} workspaceLoading={workspaceLoading} workspaceError={workspaceError}/>:<EvidencePage/>)}
        {page === 'Settings' && <SettingsPage theme={theme} toggleTheme={toggleTheme} demoSession={demoSession} authenticated={!!session} userName={session?getDisplayName(session):'Jordan Davis'} userEmail={session?.user.email||null} notify={notify}/>}
      </main>
    </div>}
    {toast && <div className="toast" role="status"><Check size={15}/>{toast}</div>}
  </div>;
}

function Brand({ onClick }: { onClick?: () => void }) { return <button className="brand" onClick={onClick} aria-label="ReplayForge home"><span className="brand-symbol"><Activity size={18}/></span><span>replay<span className="brand-forge">forge</span></span></button>; }
function ThemeButton({ theme, toggle }: { theme: Theme; toggle: () => void }) { return <button className="theme-toggle" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>{theme === 'dark' ? <Sun size={16}/> : <Moon size={16}/>}<span>{theme === 'dark' ? 'Light' : 'Dark'}</span></button>; }
function Landing({ theme, toggleTheme, onTry, onSignIn }: { theme: Theme; toggleTheme: () => void; onTry: () => void; onSignIn: () => void }) {
  return <div className="landing"><header className="landing-nav"><Brand/><nav aria-label="Landing navigation"><a href="#how">How it works</a><a href="#features">Capabilities</a><a href="#footer">About</a></nav><div className="landing-actions"><ThemeButton theme={theme} toggle={toggleTheme}/><button className="nav-signin" onClick={onSignIn}>Sign in</button><button className="button button-small" onClick={onTry}>Try ReplayForge <ArrowRight size={14}/></button></div></header>
    <section className="hero"><div className="hero-copy"><div className="eyebrow-pill"><span className="pulse-dot"/> THE DEBUGGING WORKSPACE FOR PRODUCT TEAMS</div><h1>From vague bug report<br/>to <span>verified fix.</span></h1><p className="hero-description">ReplayForge turns the “it’s broken” message into a reproducible issue, a clear diagnosis, and a fix your team can trust.</p><div className="hero-actions"><button className="button button-primary" onClick={onTry}>Try the interactive demo <ArrowRight size={16}/></button><a className="hero-link" href="#how">See how it works <ArrowDown size={15}/></a></div><div className="hero-proof"><div className="proof-avatars"><i>RF</i><i>QA</i><i>DEV</i></div><span>One clear path from report to replay</span><span className="proof-divider"/><span className="proof-note">No setup needed to explore</span></div></div><ProductPreview onTry={onTry}/><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/></section>
    <section className="trust-strip"><span>ONE WORKFLOW, FOUR CLEAR STEPS</span><div><span><CirclePlay size={16}/> Reproduce</span><ArrowRight size={14}/><span><AudioLines size={16}/> Diagnose</span><ArrowRight size={14}/><span><Code2 size={16}/> Repair</span><ArrowRight size={14}/><span><ShieldCheck size={16}/> Verify</span></div></section>
    <section className="landing-section how-section" id="how"><div className="section-intro"><span className="section-label">A BETTER WAY TO DEBUG</span><h2>Context gets lost.<br/><span>The bug shouldn’t.</span></h2><p>Keep every detail that matters together, from the first report to the final check.</p></div><div className="steps-grid" id="features">{[{n:'01',icon:Bug,title:'Capture the report',text:'Turn a plain-language description into a focused investigation.'},{n:'02',icon:CirclePlay,title:'Replay the steps',text:'Follow a clear path through the exact interaction that failed.'},{n:'03',icon:WandSparkles,title:'Understand the cause',text:'Connect the observed behavior to a useful, reviewable fix.'},{n:'04',icon:BadgeCheck,title:'Verify the outcome',text:'Compare the failing case with a passing regression check.'}].map(({n,icon:Icon,title,text})=><article className="step-card" key={n}><div className="step-card-top"><span>{n}</span><Icon size={18}/></div><h3>{title}</h3><p>{text}</p><ArrowUpRight className="step-arrow" size={15}/></article>)}</div></section>
    <section className="landing-cta"><div className="cta-spark"><Sparkles size={18}/></div><div><span className="section-label">YOUR NEXT BUG REPORT IS A GOOD PLACE TO START</span><h2>Make the next handoff a little clearer.</h2><p>Explore the full ReplayForge sample journey. No account or setup required.</p></div><button className="button button-primary" onClick={onTry}>Explore the demo <ArrowRight size={15}/></button></section>
    <footer className="landing-footer" id="footer"><div><Brand/><span className="footer-tagline">From vague bug report to verified fix.</span></div><div className="footer-links"><a href="#how">How it works</a><a href="#features">Capabilities</a><button onClick={onTry}>Open demo</button></div><span className="footer-copyright">© 2025 ReplayForge · Product preview</span></footer></div>;
}
function ProductPreview({ onTry }: { onTry: () => void }) { return <button className="product-preview" onClick={onTry} aria-label="Open ReplayForge sample workspace"><div className="preview-glow"/><div className="preview-window"><div className="preview-titlebar"><div className="preview-lights"><i/><i/><i/></div><span>ReplayForge <span>/</span> Investigation</span><span className="preview-live"><i/> DEMO</span></div><div className="preview-body"><div className="preview-sidebar"><div className="preview-logo"><Activity size={14}/></div><i className="sel"><Bug size={13}/></i><i><CirclePlay size={13}/></i><i><FlaskConical size={13}/></i><i><Layers3 size={13}/></i></div><div className="preview-main"><div className="preview-kicker">INVESTIGATION · RF-2481</div><h3>Cart total includes a<br/>removed product</h3><div className="preview-status"><i/> REPRODUCED <span>·</span> 4 STEPS</div><div className="preview-replay"><div className="mini-store"><div>northstar<sup>®</sup></div><div className="mini-item"><i>n</i><span>Canvas Tote<small>Natural / One size</small></span><b>$32</b></div><div className="mini-total"><span>Subtotal</span><b className="wrong-price">$68.00</b></div><div className="mini-alert">EXPECTED $32.00</div></div><div className="mini-timeline"><div className="mini-step done"><i><Check size={8}/></i><span>Added 2 products</span><small>0:08</small></div><div className="mini-step done"><i><Check size={8}/></i><span>Removed Field Bottle</span><small>0:14</small></div><div className="mini-step error"><i><X size={8}/></i><span>Total still $68.00</span><small>0:17</small></div></div></div><div className="preview-footer"><span><span className="preview-pass"/> Regression check</span><b>1 failed · 1 passed</b></div></div></div><div className="preview-callout callout-left"><span className="callout-icon"><Bug size={14}/></span><span><b>One clear report</b><small>Context stays attached</small></span></div><div className="preview-callout callout-right"><span className="callout-icon"><BadgeCheck size={14}/></span><span><b>Verified in replay</b><small>Before meets after</small></span></div></div><div className="preview-open"><span>Explore the sample investigation</span><ArrowUpRight size={15}/></div></button>; }

function LiveOverview({investigations,metrics,loading,error,onCreate,onRetry,onOpen}:{investigations:Investigation[];metrics:WorkspaceMetrics|null;loading:boolean;error:string;onCreate:(report:string,websiteUrl:string,repositoryUrl:string)=>Promise<string>;onRetry:()=>void;onOpen:()=>void}) {
  const [report,setReport]=useState('');
  const [websiteUrl,setWebsiteUrl]=useState('');
  const [repositoryUrl,setRepositoryUrl]=useState('');
  const [saving,setSaving]=useState(false);
  const [saveError,setSaveError]=useState('');
  const [savedMessage,setSavedMessage]=useState('');
  const submit=async()=>{
    setSaveError('');setSavedMessage('');setSaving(true);
    try { setSavedMessage(await onCreate(report,websiteUrl,repositoryUrl)); setReport(''); setWebsiteUrl(''); setRepositoryUrl(''); }
    catch (reason) { const message=reason instanceof Error?reason.message:'Investigation could not be saved.'; if(message.startsWith('Investigation saved,')){setReport('');setWebsiteUrl('');setRepositoryUrl('');} setSaveError(message); }
    finally { setSaving(false); }
  };
  return <div className="workspace-content">
    <div className="workspace-heading"><div><span className="section-label">YOUR WORKSPACE</span><h1>Bug Investigation Workspace</h1><p>Save bug reports and return to them later.</p></div><span className="demo-mark"><span/> DATABASE CONNECTED</span></div>
    <section className="report-composer"><div className="composer-top"><div className="composer-icon"><AudioLines size={17}/></div><div><h2>Start with what you know</h2><p>Provide the website, optional repository context and observed bug.</p></div><span className="sample-label">AUTHENTICATED RUN</span></div><label className="investigation-field">Website URL<input type="url" value={websiteUrl} onChange={event=>setWebsiteUrl(event.target.value)} placeholder="https://example.com" required/></label><label className="investigation-field">GitHub repository URL <span>(optional; context only, repository code is not executed)</span><input type="url" value={repositoryUrl} onChange={event=>setRepositoryUrl(event.target.value)} placeholder="https://github.com/owner/repository"/></label><label className="investigation-field">Bug description<textarea aria-label="Bug description" value={report} onChange={event=>setReport(event.target.value)} placeholder="Describe what happened and what you expected instead." required/></label><div className="composer-bottom"><span>Creates a persisted investigation and requests a real isolated browser run.</span><button className="button button-primary" disabled={saving||loading||!!error||!report.trim()||!websiteUrl.trim()} onClick={()=>void submit()}>{saving?<><i className="submit-spinner"/>Running…</>:<>Run investigation <ArrowRight size={15}/></>}</button></div>{saveError&&<p className="lamp-form-message error" role="alert">{saveError}</p>}{savedMessage&&<p className="lamp-form-message success" role="status">{savedMessage}</p>}</section>
    {error&&<div className="sample-banner" role="alert"><span>{error}</span><button className="subtle-button" onClick={onRetry}>Retry</button></div>}
    <div className="content-two-col"><section className="overview-section"><div className="section-heading"><div><span className="section-label">INVESTIGATION HISTORY</span><h2>Saved reports</h2></div><button className="subtle-button" onClick={onOpen}>All investigations <ArrowRight size={14}/></button></div>
      {loading?<p role="status" className="surface">Loading workspace investigations…</p>:error?null:investigations.length===0?<div className="surface"><h3>No investigations yet</h3><p>Save a report above to create the first investigation in this workspace.</p></div>:investigations.slice(0,5).map(item=><article className="investigation-card" key={item.id}><div className="investigation-card-top"><span className="bug-icon"><Bug size={17}/></span><span className="investigation-id">{item.id.slice(0,8).toUpperCase()} <i/> {item.priority.toUpperCase()}</span><span className="investigation-state"><i/> {item.status.replace('_',' ').toUpperCase()}</span></div><h3>{item.title}</h3><p>{item.report}</p><div className="investigation-card-bottom"><span>Created {new Date(item.created_at).toLocaleDateString()}</span></div></article>)}
      <div className="overview-stats"><div><span>Investigations</span><b>{metrics?.investigations??'—'}</b><small>Saved records</small></div><div><span>Runs</span><b>{metrics?.runs??'—'}</b><small>Persisted run records</small></div><div><span>Browser replays</span><b>{metrics?.replays??'—'}</b><small>Persisted replay records</small></div></div>
    </section><section className="activity-section"><div className="section-heading"><div><span className="section-label">DATABASE COUNTS</span><h2>Recorded activity</h2></div></div><div className="workflow-list"><div className="workflow-item"><span className="workflow-icon"><Bug size={15}/></span><span className="workflow-copy"><b>Saved investigations</b><small>Database records in this workspace</small></span><span className="workflow-step">{metrics?.investigations??'—'}</span></div><div className="workflow-item"><span className="workflow-icon"><CirclePlay size={15}/></span><span className="workflow-copy"><b>Browser replay records</b><small>No replay engine is connected</small></span><span className="workflow-step">{metrics?.replays??'—'}</span></div><div className="workflow-item"><span className="workflow-icon"><FlaskConical size={15}/></span><span className="workflow-copy"><b>Test run records</b><small>No test runner is connected</small></span><span className="workflow-step">{metrics?.testRuns??'—'}</span></div></div></section></div>
  </div>;
}

function Overview({ report,setReport,notify,onOpen }: {report:string;setReport:(s:string)=>void;notify:(s:string)=>void;onOpen:()=>void}) {
  return <div className="workspace-content"><div className="workspace-heading"><div><span className="section-label">GOOD AFTERNOON, JORDAN</span><h1>Bug Investigation Workspace</h1><p>Turn scattered bug reports into a shared path to a fix.</p></div><span className="demo-mark"><span/> SAMPLE WORKSPACE</span></div><section className="report-composer"><div className="composer-top"><div className="composer-icon"><AudioLines size={17}/></div><div><h2>Start with what you know</h2><p>Describe the behavior in your own words. The details can come later.</p></div><span className="sample-label">DEMO INTERACTION</span></div><textarea aria-label="Bug report" value={report} onChange={e=>setReport(e.target.value)} placeholder="When I remove one product from my shopping cart, the total price still includes the removed product."/><div className="composer-bottom"><span>Tip: what happened, and what did you expect instead?</span><button className="button button-primary" onClick={()=>notify('Report captured locally. Automated investigation is not connected.')}><Sparkles size={15}/> Start investigation <ArrowRight size={15}/></button></div></section><div className="content-two-col"><section className="overview-section"><div className="section-heading"><div><span className="section-label">IN PROGRESS</span><h2>Pick up where you left off</h2></div><button className="subtle-button" onClick={onOpen}>All investigations <ArrowRight size={14}/></button></div><InvestigationCard onOpen={onOpen}/><div className="overview-stats"><div><span>Sample investigations</span><b>03</b><small>In this workspace</small></div><div><span>Replays in demo</span><b>02</b><small>Simulated sequences</small></div><div><span>Checks shown</span><b>04</b><small>Example outcomes</small></div></div></section><section className="activity-section"><div className="section-heading"><div><span className="section-label">YOUR WORKSPACE</span><h2>One investigation, end to end</h2></div></div><div className="workflow-list">{[{icon:Bug,name:'Report captured',meta:'Plain language · RF-2481',status:'done'},{icon:CirclePlay,name:'Reproduction mapped',meta:'4 sample browser steps',status:'done'},{icon:Code2,name:'Fix suggestion ready',meta:'Reviewable code preview',status:'current'},{icon:ShieldCheck,name:'Regression verified',meta:'After-fix replay available',status:'later'}].map(({icon:Icon,name,meta,status},i)=><button key={name} className={`workflow-item ${status}`} onClick={()=>onOpen()}><span className="workflow-icon">{status==='done'?<Check size={14}/>:<Icon size={15}/>}</span><span className="workflow-copy"><b>{name}</b><small>{meta}</small></span><span className="workflow-step">0{i+1}</span></button>)}</div><button className="workflow-link" onClick={onOpen}>Continue the demo journey <ArrowRight size={14}/></button></section></div><div className="workspace-footnote"><ShieldCheck size={14}/><span><b>Demonstration environment.</b> Browser activity, diagnosis, code changes and checks shown here are simulated sample content.</span><button onClick={()=>notify('This preview has no connected services or external integrations.')}>What’s connected? <ArrowUpRight size={13}/></button></div></div>;
}
function DatabaseRecordsPage({page,workspaceId,workspaceLoading,workspaceError}:{page:WorkspaceDataPage;workspaceId:string|null;workspaceLoading:boolean;workspaceError:string}) {
  const [records,setRecords]=useState<WorkspacePageRecord[]>([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let active=true;
    let pollTimer:number|undefined;
    if(!workspaceId){setRecords([]);setLoading(workspaceLoading);setError(workspaceError);return()=>{active=false};}
    setLoading(true);setError('');
    const refresh=async()=>{
      try {
        const rows=await listWorkspacePageRecords(page,workspaceId);
        if(!active)return;
        setRecords(rows);
        if(page==='Browser Replay'&&(rows as BrowserReplayResult[]).some(row=>row.status==='queued'||row.status==='running')) pollTimer=window.setTimeout(()=>void refresh(),2000);
      } catch(reason) { if(active)setError(reason instanceof Error?reason.message:'Workspace records could not be loaded.'); }
      finally { if(active)setLoading(false); }
    };
    void refresh();
    return()=>{active=false;if(pollTimer!==undefined)window.clearTimeout(pollTimer)};
  },[page,workspaceId,workspaceLoading,workspaceError,retry]);
  const title=page==='Browser Replay'?'Browser Replay':page==='Test Runs'?'Test Runs':page==='Fix Suggestions'?'Fix Suggestions':'Evidence History';
  const empty=page==='Browser Replay'?'No browser replay records have been created. Submit an authenticated investigation with a website URL to request a real browser run.':page==='Test Runs'?'No test run records have been created. No tests have been run.':page==='Fix Suggestions'?'No diagnosis or fix suggestion records have been created. AI analysis and code generation are not connected.':'No evidence artifact metadata has been recorded.';
  return <div className="workspace-content"><div className="workspace-heading"><div><span className="section-label">DATABASE RECORDS</span><h1>{title}</h1><p>Records returned from your authenticated workspace.</p></div><span className="demo-mark"><span/> PERSISTED DATA</span></div>
    {error&&<div className="sample-banner" role="alert"><span>{error}</span><button className="subtle-button" onClick={()=>setRetry(value=>value+1)}>Retry</button></div>}
    {loading?<section className="surface" role="status">Loading {title.toLowerCase()}…</section>:error?null:records.length===0?<section className="surface"><h2>No records yet</h2><p>{empty}</p></section>:page==='Browser Replay'?<section className="overview-section">{(records as BrowserReplayResult[]).map(row=>{let result:{error?:string;page_title?:string;final_url?:string;http_status?:number|null;console_errors?:string[];failed_requests?:string[]}={};try{result=row.run_summary?JSON.parse(row.run_summary):{}}catch{/* failure summaries may be plain text */}const state=row.status==='succeeded'?'completed':row.status;return <article className="surface" key={row.id}><h2>Browser replay</h2><p>Status: {state}{row.browser?' · '+row.browser:''}</p>{result.error&&<p role="alert">Run error: {result.error}</p>}{result.page_title&&<p>Page: {result.page_title} · HTTP {result.http_status??'unknown'}</p>}{result.final_url&&<p><a href={result.final_url} target="_blank" rel="noreferrer">{result.final_url}</a></p>}{row.status==='succeeded'&&<><details><summary>Console errors ({result.console_errors?.length??0})</summary>{result.console_errors?.length?<ul>{result.console_errors.map((item,index)=><li key={index}>{item}</li>)}</ul>:<p>No browser console errors were captured.</p>}</details><details><summary>Failed requests ({result.failed_requests?.length??0})</summary>{result.failed_requests?.length?<ul>{result.failed_requests.map((item,index)=><li key={index}>{item}</li>)}</ul>:<p>No failed requests were captured.</p>}</details></>}{(row.status==='running'||row.status==='queued')&&<p role="status">Browser run is in progress. This view refreshes automatically while it is queued or running.</p>}{row.screenshot_url&&<a href={row.screenshot_url} target="_blank" rel="noreferrer"><img className="replay-evidence-image" src={row.screenshot_url} alt={`Actual browser screenshot for replay ${row.id.slice(0,8)}`}/></a>}<small>Created {new Date(row.created_at).toLocaleString()}</small></article>})}</section>:page==='Test Runs'?<section className="overview-section">{(records as TestRun[]).map(row=><article className="surface" key={row.id}><h2>Test run</h2><p>Status: {row.status}</p>{row.summary&&<p>{row.summary}</p>}<small>Created {new Date(row.created_at).toLocaleString()}</small></article>)}</section>:page==='Fix Suggestions'?<section className="overview-section">{(records.filter((row):row is AiDiagnosis=>'provider' in row) as AiDiagnosis[]).map(row=><article className="surface" key={row.id}><h2>Diagnosis</h2><p>Status: {row.status} · {row.provider} / {row.model}</p>{row.summary&&<p>{row.summary}</p>}<small>Created {new Date(row.created_at).toLocaleString()}</small></article>)}{(records.filter((row):row is FixSuggestion=>'diagnosis_id' in row) as FixSuggestion[]).map(row=><article className="surface" key={row.id}><h2>{row.title}</h2><p>Status: {row.status}</p>{row.explanation&&<p>{row.explanation}</p>}{row.file_path&&<small>{row.file_path}</small>}</article>)}</section>:<section className="overview-section">{(records as EvidenceArtifact[]).map(row=><article className="surface" key={row.id}><h2>{row.file_name}</h2><p>{row.media_type} · {row.byte_size.toLocaleString()} bytes</p><small>Artifact metadata · {new Date(row.created_at).toLocaleString()}</small></article>)}</section>}
  </div>;
}

function PersistedInvestigations({items,loading,error,onRetry,onOpenOverview}:{items:Investigation[];loading:boolean;error:string;onRetry:()=>void;onOpenOverview:()=>void}) {
  return <div className="workspace-content"><div className="workspace-heading"><div><span className="section-label">DATABASE RECORDS</span><h1>Investigations</h1><p>Reports saved in your authenticated workspace.</p></div><span className="demo-mark"><span/> PERSISTED DATA</span></div>
    {error&&<div className="sample-banner" role="alert"><span>{error}</span><button className="subtle-button" onClick={onRetry}>Retry</button></div>}
    {loading?<section className="surface" role="status">Loading investigations…</section>:error?null:items.length===0?<section className="surface"><h2>No investigations yet</h2><p>Saved reports will appear here. No sample investigation is inserted into your workspace.</p><button className="button button-secondary" onClick={onOpenOverview}>Create an investigation</button></section>:<section className="overview-section"><div className="section-heading"><div><span className="section-label">SAVED REPORTS</span><h2>{items.length} {items.length===1?'investigation':'investigations'}</h2></div></div>{items.map(item=><article className="investigation-card" key={item.id}><div className="investigation-card-top"><span className="bug-icon"><Bug size={17}/></span><span className="investigation-id">{item.id.slice(0,8).toUpperCase()} <i/> {item.priority.toUpperCase()}</span><span className="investigation-state"><i/> {item.status.replace('_',' ').toUpperCase()}</span></div><h3>{item.title}</h3><p>{item.report}</p><div className="investigation-card-bottom"><span>Created {new Date(item.created_at).toLocaleString()}</span></div></article>)}</section>}
  </div>;
}

function InvestigationDemo({notify,onNavigate}:{notify:(s:string)=>void;onNavigate:(p:Page)=>void}) {
  const [playing,setPlaying]=useState(false); const [afterReplay,setAfterReplay]=useState(false);const [selected,setSelected]=useState(0);const[showCode,setShowCode]=useState(true);const[showEvidence,setShowEvidence]=useState(true);const[compare,setCompare]=useState<'before'|'after'>('before');
  useEffect(()=>{if(!playing)return;const timer=window.setInterval(()=>setSelected(i=>{if(i>=demoInvestigation.steps.length-1){setPlaying(false);return i}return i+1}),850);return()=>window.clearInterval(timer)},[playing]);
  const start=(after=false)=>{setAfterReplay(after);setSelected(0);setPlaying(true);setCompare(after?'after':'before')};
  return <div className="workspace-content investigation-content"><div className="workspace-heading investigation-heading"><div><button className="back-crumb" onClick={()=>onNavigate('Overview')}><ChevronLeft size={14}/> Overview</button><span className="section-label">SAMPLE INVESTIGATION · {demoInvestigation.id}</span><h1>Cart total includes a removed product</h1><p>Reproduce the reported cart behavior, inspect the suggested change, and run the sample verification.</p></div><span className="demo-mark"><span/> SIMULATED JOURNEY</span></div><div className="sample-banner"><Sparkles size={15}/><span><b>Sample investigation.</b> Replay frames, analysis, test output and the proposed code are demonstrations. No browser or repository is connected.</span></div><section className="report-summary"><div><span className="section-label">ORIGINAL BUG REPORT</span><p>“{demoInvestigation.report}”</p></div><button className="quiet-icon-button" aria-label="Copy report" onClick={async()=>{try{await navigator.clipboard.writeText(demoInvestigation.report);notify('Sample report copied to clipboard.')}catch{notify('Clipboard access is unavailable in this browser.')}}}><Copy size={15}/></button></section><div className="investigation-grid"><section className="surface replay-surface"><div className="surface-heading"><div><span className="section-label">BROWSER REPLAY · SAMPLE FRAMES</span><h2>{afterReplay?'After-fix replay':'Reproduction replay'}</h2></div><span className={`replay-status ${playing?'playing':''}`}><i/>{playing?'PLAYING':'PAUSED'}</span></div><StoreFrame after={afterReplay&&compare==='after'} step={selected}/><div className="replay-controls"><button className="play-button" onClick={()=>playing?setPlaying(false):start(afterReplay)} aria-label={playing?'Pause replay':'Start replay'}>{playing?<Pause size={15}/>:<Play size={15}/>}</button><div className="replay-track"><div className="track-progress" style={{width:`${(selected/(demoInvestigation.steps.length-1))*100}%`}}/></div><span className="replay-time">00:{String([0,8,14,17][selected]).padStart(2,'0')} / 00:17</span><button className="quiet-icon-button" aria-label="Restart replay" onClick={()=>{setPlaying(false);setSelected(0)}}><RefreshCw size={14}/></button></div><div className="timeline-list">{demoInvestigation.steps.map((step,i)=><button key={step.title} className={`timeline-row ${selected===i?'selected':''} ${selected>i?'complete':''}`} onClick={()=>{setSelected(i);setPlaying(false)}}><span className="timeline-dot">{selected>i?<Check size={10}/>:i===3?<AlertCircleIcon/>:<span/>}</span><span className="timeline-text"><b>{step.title}</b><small>{step.detail}</small></span><time>00:{String([0,8,14,17][i]).padStart(2,'0')}</time></button>)}</div><div className="replay-caption"><span><span className="green-dot"/> Interaction sequence is simulated</span><span>Sample viewport · 1440 × 900</span></div></section>
      <div className="investigation-side"><section className="surface result-surface"><div className="surface-heading"><div><span className="section-label">REGRESSION CHECK · SAMPLE</span><h2>{afterReplay&&compare==='after'?'After-fix result':'Original result'}</h2></div><span className={`outcome-chip ${afterReplay&&compare==='after'?'pass':'fail'}`}>{afterReplay&&compare==='after'?<Check size={12}/>:<X size={12}/>} {afterReplay&&compare==='after'?'PASSING':'FAILING'}</span></div><div className="test-case"><span className={`test-mark ${afterReplay&&compare==='after'?'pass':'fail'}`}>{afterReplay&&compare==='after'?<Check size={14}/>:<X size={14}/>}</span><div><b>cart-total-updates-on-remove</b><small>{afterReplay&&compare==='after'?'Expected $32.00 · Received $32.00':'Expected $32.00 · Received $68.00'}</small></div></div><div className="test-case muted-test"><span className="test-mark pass"><Check size={14}/></span><div><b>cart-count-decrements-on-remove</b><small>Expected 1 item · Received 1 item</small></div><span className="pass-label">PASS</span></div><div className="test-run-info"><span><Terminal size={13}/> 2 sample checks</span><span><Timer size={13}/> 184 ms</span></div><div className="result-tabs"><button className={compare==='before'?'active':''} onClick={()=>setCompare('before')}>Before suggestion <span className="tab-fail"/></button><button className={compare==='after'?'active':''} onClick={()=>setCompare('after')}>After suggestion <span className="tab-pass"/></button></div><p className="sim-note">{compare==='after'?'Simulated passing outcome. No code was changed or executed.':'Demonstration failure. This is not output from a real test runner.'}</p></section>
      <section className="surface cause-surface"><div className="surface-heading"><div><span className="section-label">DIAGNOSIS · DEMO</span><h2>Suspected root cause</h2></div><span className="confidence-chip">SAMPLE ANALYSIS</span></div><p className="cause-summary">{demoInvestigation.rootCause}</p><button className="code-expander" onClick={()=>setShowCode(v=>!v)}><span><FileCode2 size={14}/> Proposed code change</span>{showCode?<ChevronDown size={15}/>:<ChevronRight size={15}/>}</button>{showCode&&<div className="code-panel"><div className="code-header"><span><span/> cartStore.ts</span><span>DEMONSTRATION ONLY</span></div><pre><code><span className="code-muted">// Recalculate from the updated cart</span>{'\n'}<span className="code-remove">- const total = previousCart.total;</span>{'\n'}<span className="code-add">+ const total = calculateTotal(updatedCart);</span>{'\n'}<span className="code-add">+ setCart({`{ ...updatedCart, total }`});</span></code></pre></div>}<div className="cause-callout"><WandSparkles size={15}/><span><b>Why this may help</b><small>It derives the displayed subtotal from the latest item list after removal.</small></span></div><div className="cause-actions"><button className="button button-secondary" onClick={()=>notify('Patch preview only. No source files are changed.')}>Review suggestion <ArrowUpRight size={14}/></button><button className="button button-primary" onClick={()=>start(true)}><Play size={13}/> Replay after fix</button></div></section></div></div>
      <section className="surface compare-surface"><div className="surface-heading"><div><span className="section-label">OUTCOME COMPARISON</span><h2>See what changes in the demo</h2></div><div className="compare-toggle"><button className={compare==='before'?'active':''} onClick={()=>setCompare('before')}>Before</button><button className={compare==='after'?'active':''} onClick={()=>setCompare('after')}>After</button></div></div><div className="compare-grid"><CompareState after={false} active={compare==='before'}/><div className="compare-connector"><ArrowRight size={16}/><span>proposed<br/>change</span></div><CompareState after active={compare==='after'}/></div><p className="compare-disclaimer"><ShieldCheck size={14}/> The “after” state is a simulated example of expected behavior, not a verified fix.</p></section>
      <section className="surface evidence-surface"><button className="evidence-heading" onClick={()=>setShowEvidence(v=>!v)}><span><span className="section-label">CAPTURED ARTIFACTS · DEMO</span><b>Evidence history <small>3 sample artifacts</small></b></span>{showEvidence?<ChevronDown size={16}/>:<ChevronRight size={16}/>}</button>{showEvidence&&<div className="evidence-items"><EvidenceItem icon={Image} title="cart-after-removal.png" detail="Representative frame · Sample viewport"/><EvidenceItem icon={Terminal} title="browser-console.log" detail="Example console output · 2.4 KB"/><EvidenceItem icon={FileText} title="regression-check.txt" detail="Sample test result · Before and after"/></div>}</section>
      <div className="workspace-footnote"><ShieldCheck size={14}/><span>All diagnosis, replay and test behavior on this page is simulated for product exploration.</span></div></div>;
}
function AlertCircleIcon(){return <span className="tiny-alert">!</span>}
function StoreFrame({after,step}:{after:boolean;step:number}){return <div className="store-frame"><div className="store-browserbar"><div><i/><i/><i/></div><span>demo.storefront.local / cart</span><span className="store-demo-pill">REPRESENTATIVE FRAME</span></div><div className="store-page"><header><span>northstar<sup>®</sup></span><nav>SHOP&nbsp;&nbsp;&nbsp; JOURNAL&nbsp;&nbsp;&nbsp; ABOUT</nav><span>◌ &nbsp;{after?'01':'01'}</span></header><div className="store-page-content"><div className="store-page-intro"><span>YOUR CART <i>01 ITEM</i></span><h3>Thoughtful things,<br/>made for everyday.</h3></div><div className="store-cart-card"><span className="product-block">n</span><span className="product-info"><b>Canvas Tote</b><small>Natural · One size</small></span><b>$32.00</b></div>{!after&&step<3&&<div className="store-cart-card second-product"><span className="product-block bottle">f</span><span className="product-info"><b>Field Bottle</b><small>Slate · 650 ml</small></span><b>$36.00</b></div>}<div className={`store-subtotal ${!after&&step>=3?'stale-subtotal':''}`}><span>Subtotal</span><b>{after?'$32.00':step>=3?'$68.00':'$68.00'}</b></div><div className="store-frame-checkout">Continue to checkout <ArrowRight size={12}/></div></div><div className={`frame-overlay ${after?'frame-fixed':''}`}>{after?'EXPECTED TOTAL · $32.00':step>=3?'STALE TOTAL · EXPECTED $32.00':'SAMPLE CART STATE'}</div></div></div>}
function CompareState({after,active}:{after:boolean;active:boolean}){return <div className={`compare-state ${active?'is-active':''}`}><div className="compare-state-head"><span className={`compare-indicator ${after?'after':''}`}/><b>{after?'AFTER SUGGESTION':'BEFORE SUGGESTION'}</b><span className={`outcome-chip ${after?'pass':'fail'}`}>{after?'PASSING':'FAILING'}</span></div><div className="compare-state-body"><div><span>Cart items</span><b>{after?'1 item':'1 item'}</b></div><div><span>Expected subtotal</span><b>$32.00</b></div><div><span>Displayed subtotal</span><b className={after?'good-price':'bad-price'}>{after?'$32.00':'$68.00'}</b></div></div><div className={`compare-state-foot ${after?'after':''}`}>{after?<><Check size={13}/> Matches expected subtotal</>:<><X size={13}/> Removed item still counted</>}</div></div>}
function EvidenceItem({icon:Icon,title,detail}:{icon:typeof Image;title:string;detail:string}){return <details className="artifact-row"><summary><span className="artifact-icon"><Icon size={16}/></span><span className="artifact-copy"><b>{title}</b><small>{detail}</small></span><span className="artifact-expand">Inspect <ChevronDown size={13}/></span></summary><div className="artifact-detail">{title.endsWith('.png')?<div className="artifact-preview"><StoreFrame after={false} step={3}/></div>:<pre>{title.endsWith('.log')?'[demo] cart.remove("field-bottle")\n[demo] subtotal snapshot: 68.00\n[demo] expected subtotal: 32.00\nThis is representative sample text only.':'PASS cart-count-decrements-on-remove\nFAIL cart-total-updates-on-remove\nExpected $32.00 · Received $68.00\nThis is representative sample output only.'}</pre>}</div></details>}

function ReplayPage({notify}:{notify:(s:string)=>void}){const[step,setStep]=useState(0);const[playing,setPlaying]=useState(false);useEffect(()=>{if(!playing)return;const t=window.setInterval(()=>setStep(v=>{if(v>=demoInvestigation.steps.length-1){setPlaying(false);return v}return v+1}),900);return()=>window.clearInterval(t)},[playing]);return <div className="workspace-content"><div className="workspace-heading"><div><span className="section-label">INTERACTIVE WALKTHROUGH</span><h1>Browser Replay</h1><p>Step through a representative cart reproduction sequence.</p></div><span className="demo-mark"><span/> SIMULATED</span></div><div className="replay-page-grid"><section className="surface replay-main"><div className="surface-heading"><div><span className="section-label">RF-2481 · SAMPLE SESSION</span><h2>Remove one product from the cart</h2></div><button className="button button-primary" onClick={()=>{setStep(0);setPlaying(v=>!v)}}>{playing?<Pause size={14}/>:<Play size={14}/>} {playing?'Pause replay':'Start replay'}</button></div><StoreFrame after={false} step={step}/><div className="replay-page-track"><button className="icon-quiet" onClick={()=>setStep(v=>Math.max(0,v-1))}><ChevronLeft size={16}/></button>{demoInvestigation.steps.map((s,i)=><button key={s.title} onClick={()=>{setStep(i);setPlaying(false)}} className={`replay-page-dot ${step===i?'active':''} ${step>i?'done':''}`} aria-label={`Go to step ${i+1}: ${s.title}`}><span>{step>i?<Check size={11}> </Check>:i+1}</span></button>)}<button className="icon-quiet" onClick={()=>setStep(v=>Math.min(3,v+1))}><ChevronRight size={16}/></button></div><p className="replay-page-current"><b>Step {step+1}.</b> {demoInvestigation.steps[step].detail}</p></section><aside className="surface replay-steps"><span className="section-label">REPLAY TIMELINE</span><h2>Four sample steps</h2>{demoInvestigation.steps.map((s,i)=><button className={`timeline-row ${step===i?'selected':''} ${step>i?'complete':''}`} key={s.title} onClick={()=>{setStep(i);setPlaying(false)}}><span className="timeline-dot">{step>i?<Check size={10}/>:<span/>}</span><span className="timeline-text"><b>{s.title}</b><small>{s.detail}</small></span><time>0:{['00','08','14','17'][i]}</time></button>)}<div className="sample-banner small-banner"><Sparkles size={14}/> These are illustrative frames, not a live browser session.</div><button className="button button-secondary button-full" onClick={()=>notify('A real browser replay service is not connected.')}>Replay controls <ExternalLink size={13}/></button></aside></div></div>}
function TestRuns(){return <div className="workspace-content"><div className="workspace-heading"><div><span className="section-label">REGRESSION RESULTS</span><h1>Test Runs</h1><p>Compare the sample behavior before and after the suggested change.</p></div><span className="demo-mark"><span/> SAMPLE OUTPUT</span></div><div className="surface test-runs-intro"><div className="intro-icon"><FlaskConical size={18}/></div><div><b>Cart totals regression check</b><p>Demonstration fixture · 2 checks · No test runner connected</p></div><span className="run-time"><Timer size={14}/>184 ms sample</span></div><div className="full-test-grid"><TestResult title="Before suggestion" subtitle="Reported behavior" state="fail"/><TestResult title="After suggestion" subtitle="Simulated expected behavior" state="pass"/></div><div className="sample-banner"><ShieldCheck size={15}/><span><b>These results are simulated.</b> No code was patched and no tests were run against a project.</span></div></div>}
function TestResult({title,subtitle,state}:{title:string;subtitle:string;state:'pass'|'fail'}){return <section className="surface test-result"><div className="surface-heading"><div><span className="section-label">{subtitle.toUpperCase()}</span><h2>{title}</h2></div><span className={`outcome-chip ${state}`}>{state==='pass'?<Check size={12}/>:<X size={12}/>} {state==='pass'?'PASSING':'FAILING'}</span></div><div className="test-result-line"><span className={`test-mark ${state}`}>{state==='pass'?<Check size={14}/>:<X size={14}/>}</span><div><b>cart-total-updates-on-remove</b><small>Expected $32.00 · Received {state==='pass'?'$32.00':'$68.00'}</small></div></div><div className="test-result-line"><span className="test-mark pass"><Check size={14}/></span><div><b>cart-count-decrements-on-remove</b><small>Expected 1 item · Received 1 item</small></div></div><div className={`result-summary ${state}`}>{state==='pass'?<Check size={14}/>:<AlertCircleIcon/>}{state==='pass'?'Both sample checks pass in the proposed after-state.':'The sample subtotal check fails after removing Field Bottle.'}</div></section>}
function FixPage({notify}:{notify:(s:string)=>void}){const[expanded,setExpanded]=useState(true);return <div className="workspace-content"><div className="workspace-heading"><div><span className="section-label">REVIEWABLE SUGGESTION</span><h1>Fix Suggestions</h1><p>A proposed change based on the sample stale-cart observation.</p></div><span className="demo-mark"><span/> NOT APPLIED</span></div><section className="surface fix-overview"><div className="fix-overview-icon"><WandSparkles size={18}/></div><div><span className="section-label">SUSPECTED ROOT CAUSE</span><h2>Subtotal retained from a previous cart snapshot</h2><p>{demoInvestigation.rootCause}</p></div></section><section className="surface fix-code-surface"><button className="fix-code-heading" onClick={()=>setExpanded(v=>!v)}><span><FileCode2 size={16}/> <b>Suggested patch preview</b><small>cartStore.ts · demonstration diff</small></span>{expanded?<ChevronDown size={15}/>:<ChevronRight size={15}/>}</button>{expanded&&<div className="large-code"><div className="code-header"><span><span/> cartStore.ts</span><span>ILLUSTRATIVE DIFF</span></div><pre><code><span className="code-muted">// Recalculate using the latest cart state after removal</span>{'\n'}<span className="code-remove">- const total = previousCart.total;</span>{'\n'}<span className="code-add">+ const updatedCart = removeItem(cart, productId);</span>{'\n'}<span className="code-add">+ const total = calculateTotal(updatedCart);</span>{'\n'}<span className="code-add">+ setCart({`{ ...updatedCart, total }`});</span></code></pre></div>}<div className="fix-bottom"><span><ShieldCheck size={14}/> This preview does not edit a repository.</span><button className="button button-primary" onClick={()=>notify('Suggested patch is only a demo preview. No files were changed.')}>Review suggested change <ArrowUpRight size={14}/></button></div></section><div className="fix-explanation-grid"><section className="surface fix-explain"><span className="explain-number">01</span><h3>What the sample suggests</h3><p>The visible subtotal may be calculated from the cart snapshot captured before removal.</p></section><section className="surface fix-explain"><span className="explain-number">02</span><h3>What the example changes</h3><p>Recalculate the subtotal from the updated item list after the remove action.</p></section><section className="surface fix-explain"><span className="explain-number">03</span><h3>What still needs verification</h3><p>A developer should review and run this idea against the real application and tests.</p></section></div></div>}
function EvidencePage(){return <div className="workspace-content"><div className="workspace-heading"><div><span className="section-label">ARTIFACTS & HISTORY</span><h1>Evidence History</h1><p>Review the example artifacts attached to investigation RF-2481.</p></div><span className="demo-mark"><span/> DEMONSTRATION</span></div><section className="surface evidence-page-list"><div className="surface-heading"><div><span className="section-label">RF-2481 · CART / TOTALS</span><h2>Sample evidence</h2></div><span className="artifact-count">3 items</span></div><EvidenceItem icon={Image} title="cart-after-removal.png" detail="Representative browser frame · Sample viewport 1440 × 900"/><EvidenceItem icon={Terminal} title="browser-console.log" detail="Example console notes · 2.4 KB"/><EvidenceItem icon={FileText} title="regression-check.txt" detail="Example test output · Failing before / passing sample after"/><div className="sample-banner small-banner"><Sparkles size={14}/> Evidence items are named examples. No browser artifacts were captured.</div></section></div>}
function SettingsPage({theme,toggleTheme,demoSession,authenticated,userName,userEmail,notify}:{theme:Theme;toggleTheme:()=>void;demoSession:boolean;authenticated:boolean;userName:string;userEmail:string|null;notify:(s:string)=>void}){const[replayHints,setReplayHints]=useState(true);const[compact,setCompact]=useState(false);return <div className="workspace-content"><div className="workspace-heading"><div><span className="section-label">PREFERENCES</span><h1>Settings</h1><p>Adjust how this local product preview looks and behaves.</p></div><span className="demo-mark"><span/> SAVED LOCALLY</span></div><section className="surface settings-group"><div className="settings-group-title"><div className="settings-group-icon"><Sun size={16}/></div><div><h2>Appearance</h2><p>Your theme preference is stored in this browser.</p></div></div><div className="setting-row"><span><b>Color theme</b><small>Choose an appearance or follow your operating system.</small></span><div className="theme-options"><button className={theme==='light'?'active':''} onClick={()=>{if(theme==='dark')toggleTheme()}}><Sun size={14}/> Light</button><button className={theme==='dark'?'active':''} onClick={()=>{if(theme==='light')toggleTheme()}}><Moon size={14}/> Dark</button></div></div></section><section className="surface settings-group"><div className="settings-group-title"><div className="settings-group-icon"><Layers3 size={16}/></div><div><h2>Workspace preferences</h2><p>Small choices for the demonstration workspace.</p></div></div><SettingToggle title="Replay guidance" text="Show notes explaining the sample replay frames." checked={replayHints} onChange={()=>setReplayHints(v=>!v)}/><SettingToggle title="Compact activity list" text="Use a tighter layout for the recent workspace activity." checked={compact} onChange={()=>setCompact(v=>!v)}/></section><section className="surface settings-group account-settings"><div className="settings-group-title"><div className="settings-group-icon"><ShieldCheck size={16}/></div><div><h2>Session & connections</h2><p>{authenticated?'Current authenticated account and service connections.':'About this local product preview.'}</p></div></div><div className="account-demo-row"><span className="account-initials">{userName.slice(0,2).toUpperCase()}</span><span><b>{authenticated?userName:demoSession?'PREVIEW MODE session':'Preview session'}</b><small>{authenticated?(userEmail||'Authenticated account'):'Authentication service is not connected'}</small></span><span className="local-session-tag"><i/> {authenticated?'AUTHENTICATED':'LOCAL ONLY'}</span></div><div className="connections-list"><span><GitBranch size={14}/> Repository connection <b>Not connected</b></span><span><CirclePlay size={14}/> Browser automation <b>Not connected</b></span><span><FlaskConical size={14}/> Test runner <b>Not connected</b></span></div></section><button className="button button-secondary" onClick={()=>notify('Your local preferences are saved in this browser.')}>Save preferences <Check size={14}/></button></div>}
function SettingToggle({title,text,checked,onChange}:{title:string;text:string;checked:boolean;onChange:()=>void}){return <div className="setting-row"><span><b>{title}</b><small>{text}</small></span><button className={`switch ${checked?'on':''}`} role="switch" aria-checked={checked} aria-label={title} onClick={onChange}><i/></button></div>}
