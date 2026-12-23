import { useEffect, useRef } from 'react';

export function CursorTrail(){
 const trail=useRef<HTMLDivElement>(null);
 useEffect(()=>{const fine=window.matchMedia('(hover: hover) and (pointer: fine)');if(!fine.matches)return;const move=(event:PointerEvent)=>{trail.current?.style.setProperty('--cursor-x',`${event.clientX}px`);trail.current?.style.setProperty('--cursor-y',`${event.clientY}px`)};window.addEventListener('pointermove',move,{passive:true});return()=>window.removeEventListener('pointermove',move)},[]);
 return <div ref={trail} className="auth-cursor-trail" aria-hidden="true"/>;
}
