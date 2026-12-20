import { useEffect, useRef } from 'react';
import animation from './ani.webm';

/* Falling snow, drawn on one fixed canvas that never blocks clicks. */
function SnowCanvas() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas && canvas.getContext('2d');
    if (!canvas || !ctx) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let flakes = [];
    let raf = 0;

    const makeFlake = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -10,
      r: Math.random() * 2.6 + 0.8,
      vy: Math.random() * 0.9 + 0.4,
      phase: Math.random() * Math.PI * 2,
      sway: Math.random() * 0.6 + 0.2,
    });

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      for (const f of flakes) {
        ctx.moveTo(f.x + f.r, f.y);
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      }
      ctx.fill();
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(160, Math.max(40, (w * h) / 9000)));
      // Keep existing flakes so mobile address-bar resizes don't make the snow jump.
      if (flakes.length > count) flakes = flakes.slice(0, count);
      while (flakes.length < count) flakes.push(makeFlake(true));
      if (reduceMotion) draw();
    };

    const tick = () => {
      for (const f of flakes) {
        f.y += f.vy;
        f.phase += 0.012;
        f.x += Math.sin(f.phase) * f.sway;
        if (f.y > h + 10) Object.assign(f, makeFlake(false));
        if (f.x > w + 10) f.x = -10;
        if (f.x < -10) f.x = w + 10;
      }
      draw();
      raf = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      window.cancelAnimationFrame(raf);
      if (!document.hidden && !reduceMotion) raf = window.requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener('resize', resize);
    if (!reduceMotion) {
      raf = window.requestAnimationFrame(tick);
      document.addEventListener('visibilitychange', onVisibility);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={ref} className="xmas-snow" aria-hidden="true" />;
}

/* Twinkling bulbs hung along the top of the screen. */
const BULBS = Array.from({ length: 70 }, (_, i) => i);

function Lights() {
  return (
    <ul className="xmas-lights" aria-hidden="true">
      {BULBS.map((i) => <li key={i} />)}
    </ul>
  );
}

export default function ChristmasDecor() {
  return (
    <>
      <SnowCanvas />
      <Lights />
      <div className="xmas-ground" aria-hidden="true" />
      <video
        className="xmas-animation"
        src={animation}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
      />
    </>
  );
}
