import { useEffect, useRef, useState } from 'react';
import dashboardOverviewImage from '../../demo-assets/01-dashboard-overview.png';
import savedInvestigationImage from '../../demo-assets/02-saved-investigation-901B637F.png';
import investigationSubmissionImage from '../../demo-assets/03-investigation-submission.png';
import workflowDemoVideo from '../../demo-assets/ReplayForge-workflow-demo.webm';
import workflowNarration from '../../demo-assets/replayforge-workflow-narration.wav';
import workflowCaptions from '../../demo-assets/replayforge-workflow-captions.vtt?no-inline';

const screens = [
  { title: 'Workspace Overview', image: dashboardOverviewImage, alt: 'ReplayForge workspace overview dashboard.' },
  { title: 'Saved Investigation', image: savedInvestigationImage, alt: 'Saved ReplayForge investigation 901B637F.' },
  { title: 'Investigation Submission', image: investigationSubmissionImage, alt: 'ReplayForge investigation submission form.' },
];

export function LoginProductShowcase() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [audioError, setAudioError] = useState('');
  const [activeScreen, setActiveScreen] = useState(0);
  const [rotationPaused, setRotationPaused] = useState(false);

  useEffect(() => {
    if (rotationPaused) return;
    const timer = window.setInterval(() => setActiveScreen(index => (index + 1) % screens.length), 3500);
    return () => window.clearInterval(timer);
  }, [rotationPaused]);

  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !audio) return;
    const startNarration = () => {
      audio.currentTime = video.currentTime;
      audio.volume = video.muted ? 0 : video.volume;
      void audio.play().catch(() => setAudioError('Narration could not start. Use the video play control to try again.'));
    };
    const pauseNarration = () => audio.pause();
    const seekNarration = () => { audio.currentTime = Math.min(video.currentTime, audio.duration || video.currentTime); };
    const syncNarration = () => {
      if (Number.isFinite(audio.duration) && Math.abs(audio.currentTime - video.currentTime) > 0.28) {
        audio.currentTime = Math.min(video.currentTime, audio.duration);
      }
      audio.volume = video.muted ? 0 : video.volume;
    };
    const endNarration = () => audio.pause();
    video.addEventListener('play', startNarration);
    video.addEventListener('pause', pauseNarration);
    video.addEventListener('seeking', seekNarration);
    video.addEventListener('timeupdate', syncNarration);
    video.addEventListener('volumechange', syncNarration);
    video.addEventListener('ended', endNarration);
    return () => {
      video.removeEventListener('play', startNarration);
      video.removeEventListener('pause', pauseNarration);
      video.removeEventListener('seeking', seekNarration);
      video.removeEventListener('timeupdate', syncNarration);
      video.removeEventListener('volumechange', syncNarration);
      video.removeEventListener('ended', endNarration);
      audio.pause();
    };
  }, []);

  return <aside className="login-product-showcase" aria-labelledby="login-showcase-title">
    <div className="login-showcase-intro">
      <span className="login-showcase-label">REPLAYFORGE WORKSPACE</span>
      <h2 id="login-showcase-title">Enter a digital world.</h2>
      <p>Sign in and pick up exactly where your last session stopped.</p>
      <div className="login-showcase-benefits">
        <div><span className="login-benefit-mark">01</span><p><strong>Shape every replay.</strong><br/>Forge clean, shareable runs from raw sessions in a few clicks.</p></div>
        <div><span className="login-benefit-mark">02</span><p><strong>See the whole timeline.</strong><br/>Scrub, compare, and share all from one workspace.</p></div>
      </div>
    </div>
    <div className="login-feature-gallery" aria-label="ReplayForge product screenshots" onPointerEnter={() => setRotationPaused(true)} onPointerLeave={() => setRotationPaused(false)} onFocus={() => setRotationPaused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setRotationPaused(false); }}>
      <div className="login-feature-stage">
        {screens.map((screen, index) => <figure className={`login-feature-card ${index === activeScreen ? 'is-active' : ''}`} key={screen.title} aria-hidden={index !== activeScreen}>
          <a href={screen.image} tabIndex={index === activeScreen ? 0 : -1} target="_blank" rel="noreferrer" aria-label={`Open full-size ${screen.title} screenshot`}>
            <img src={screen.image} alt={screen.alt} width="1920" height="1080" loading="lazy"/>
            <span>View screenshot</span>
          </a>
          <figcaption>{screen.title}</figcaption>
        </figure>)}
      </div>
      <div className="login-feature-indicators" role="group" aria-label="Choose a product screenshot">
        {screens.map((screen, index) => <button key={screen.title} type="button" className={index === activeScreen ? 'is-active' : ''} aria-label={`Show ${screen.title} screenshot`} aria-pressed={index === activeScreen} onClick={() => setActiveScreen(index)}/>) }
      </div>
    </div>
    <section className="login-demo-video" aria-labelledby="login-demo-title">
      <div className="login-demo-heading"><div><span className="login-showcase-label">PRODUCT WORKFLOW DEMONSTRATION</span><h3 id="login-demo-title">Watch demo video</h3></div><span className="login-demo-duration">62 sec</span></div>
      <video ref={videoRef} controls playsInline preload="metadata" poster={dashboardOverviewImage} aria-label="ReplayForge product workflow demonstration with synchronized narration">
        <source src={workflowDemoVideo} type="video/webm"/>
        <track kind="captions" src={workflowCaptions} srcLang="en" label="English narration" default/>
        Your browser does not support the ReplayForge workflow demonstration video.
      </video>
      <audio ref={audioRef} src={workflowNarration} preload="auto" aria-label="Synchronized English product narration"/>
      <p className="login-demo-note">The narration follows the captured workflow and describes available interface areas without claiming connected browser execution or AI diagnosis.</p>
      {audioError && <p className="login-demo-error" role="status">{audioError}</p>}
    </section>
  </aside>;
}

