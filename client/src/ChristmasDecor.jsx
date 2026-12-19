import { useEffect, useRef } from 'react';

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

/* Santa, his sleigh and a red-nosed reindeer, drawn as one inline SVG. */
function Santa() {
  return (
    <div className="xmas-santa" aria-hidden="true">
      <svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg">
        {/* reins and harness */}
        <path d="M150 70 Q200 58 236 66" fill="none" stroke="#ffd166" strokeWidth="2" />
        {/* reindeer */}
        <g>
          <line x1="238" y1="78" x2="228" y2="104" stroke="#6b4423" strokeWidth="5" strokeLinecap="round" />
          <line x1="248" y1="80" x2="254" y2="104" stroke="#6b4423" strokeWidth="5" strokeLinecap="round" />
          <line x1="266" y1="80" x2="280" y2="98" stroke="#6b4423" strokeWidth="5" strokeLinecap="round" />
          <line x1="274" y1="78" x2="292" y2="92" stroke="#6b4423" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="256" cy="70" rx="27" ry="13" fill="#8b5a2b" />
          <line x1="272" y1="62" x2="290" y2="46" stroke="#8b5a2b" strokeWidth="11" strokeLinecap="round" />
          <ellipse cx="297" cy="42" rx="11" ry="8" fill="#8b5a2b" transform="rotate(20 297 42)" />
          <circle cx="307" cy="46" r="4.5" fill="#ff3b3b" />
          <circle cx="307" cy="46" r="8" fill="#ff3b3b" opacity=".25" />
          <circle cx="296" cy="39" r="1.6" fill="#1a1a1a" />
          <path d="M292 34 L286 17 M289 26 L280 22 M296 33 L303 17 M300 25 L309 21" fill="none" stroke="#5a3a1a" strokeWidth="3" strokeLinecap="round" />
        </g>
        {/* gift sack */}
        <path d="M66 58 Q60 32 82 32 Q104 34 98 58 Z" fill="#a1887f" />
        <circle cx="82" cy="34" r="4" fill="#ffd166" />
        {/* santa */}
        <path d="M112 78 Q111 48 130 46 Q149 48 148 78 Z" fill="#e53935" />
        <rect x="112" y="63" width="36" height="5" fill="#1f1f1f" />
        <rect x="126" y="62" width="8" height="7" rx="1" fill="#ffd166" />
        <line x1="142" y1="56" x2="172" y2="68" stroke="#e53935" strokeWidth="7" strokeLinecap="round" />
        <circle cx="173" cy="69" r="4" fill="#fff" />
        <circle cx="130" cy="38" r="9.5" fill="#ffd7b5" />
        <path d="M120 38 Q130 64 140 38 Q130 45 120 38Z" fill="#fff" />
        <circle cx="133" cy="36" r="1.2" fill="#222" />
        <path d="M119 33 Q126 10 148 24 L141 33 Z" fill="#e53935" />
        <rect x="118" y="30" width="25" height="5.5" rx="2.5" fill="#fff" />
        <circle cx="149" cy="24" r="4.5" fill="#fff" />
        {/* sleigh */}
        <path d="M62 56 L100 56 L104 74 L168 74 Q177 74 171 86 Q164 96 150 96 L72 96 Q58 96 58 82 Z" fill="#c62828" />
        <path d="M60 83 L162 83" stroke="#ffd166" strokeWidth="3" fill="none" />
        <path d="M80 96 V104 M150 96 V104 M46 106 L178 106 Q192 106 192 92 M46 106 Q36 106 38 95" fill="none" stroke="#ffd166" strokeWidth="4" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export default function ChristmasDecor() {
  return (
    <>
      <SnowCanvas />
      <Lights />
      <div className="xmas-ground" aria-hidden="true" />
      <Santa />
    </>
  );
}
