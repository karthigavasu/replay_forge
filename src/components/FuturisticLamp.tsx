import { Sparkles } from 'lucide-react';
import type { CSSProperties } from 'react';

export function FuturisticLamp({on,themeName,onActivate}:{on:boolean;themeName:string;onActivate:()=>void}) {
  return <div className={`hanging-lamp ${on?'lamp-on':''}`}>
    <button className="lamp-head ripple-button" onClick={onActivate} aria-label={on?`Change lamp colour from ${themeName}`:'Turn on the ReplayForge lamp'} title={on?`Current light: ${themeName}. Click to change colour.`:'Click to switch on the experience'}>
      <span className="lamp-wire"/><span className="lamp-canopy"/><span className="lamp-shade"><i/><b/></span><span className="lamp-bulb"/><span className="lamp-flare"/>
    </button>
    <button className="lamp-cord ripple-button" onClick={onActivate} aria-label={on?`Pull cord to change to the next colour after ${themeName}`:'Pull cord to switch on the ReplayForge experience'}><span className="cord-line"/><span className="cord-pull"><Sparkles size={13}/></span><span className="cord-label">{on?`${themeName} · pull to cycle`:'Pull to illuminate'}</span></button>
    <div className="lamp-beam" aria-hidden="true"/><div className="lamp-particles" aria-hidden="true">{Array.from({length:16},(_,i)=><i key={i} style={{'--particle-index':i,'--particle-x':`${8+(i*37)%84}%`,'--particle-y':`${25+(i*29)%68}%`} as CSSProperties}/>)}</div>
  </div>;
}
