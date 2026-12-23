import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { authShowcase } from '../data/authShowcase';

export function DigitalWorld() {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => setSlide(value => (value + 1) % authShowcase.length), 3000);
    return () => window.clearInterval(id);
  }, [paused]);
  const move = (amount: number) => {
    setSlide(value => (value + amount + authShowcase.length) % authShowcase.length);
    setPaused(true);
    window.setTimeout(() => setPaused(false), 4200);
  };
  const active = authShowcase[slide];
  return <section className="digital-world" aria-label="ReplayForge digital world showcase">
    <div className="world-heading-row"><div><span className="world-live"><i/> SIX STEPS, ONE CLEARER PATH</span><h2 className="world-title">Enter a new digital world.</h2></div>
      <div className="world-controls"><button className="world-carousel-arrow" aria-label="Previous showcase scene" onClick={()=>move(-1)}><ChevronLeft size={17}/></button><span>{String(slide+1).padStart(2,'0')} <i/> 06</span><button className="world-carousel-arrow" aria-label="Next showcase scene" onClick={()=>move(1)}><ChevronRight size={17}/></button></div>
    </div>
    <div className="showcase-active" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}>
      <img key={active.key} src={active.image} alt={active.alt}/><div className="showcase-active-shade"/><span className="showcase-active-index">{active.eyebrow}</span>
      <div className="showcase-active-copy"><h3>{active.shortTitle}</h3><p>{active.description}</p></div>
    </div>
    <div className="showcase-grid" aria-label="Select an investigation scene">{authShowcase.map((item,index)=><button key={item.key} className={`showcase-tile ${index===slide?'selected':''}`} aria-label={`Show ${item.shortTitle}`} aria-current={index===slide?'true':undefined} onClick={()=>{setSlide(index);setPaused(true);window.setTimeout(()=>setPaused(false),4200)}}>
      <img src={item.image} alt=""/><span className="showcase-tile-shade"/><span className="showcase-tile-index">{String(index+1).padStart(2,'0')}</span><b>{item.shortTitle}</b>
    </button>)}</div>
    <div className="world-indicators" role="group" aria-label="Choose a showcase scene">{authShowcase.map((item,index)=><button key={item.key} aria-label={`Show ${item.shortTitle}`} aria-current={slide===index?'true':undefined} className={slide===index?'active':''} onClick={()=>{setSlide(index);setPaused(true);window.setTimeout(()=>setPaused(false),4200)}}/>)}</div>
  </section>;
}
