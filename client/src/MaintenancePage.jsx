import { useEffect, useRef, useState } from 'react';
import barrier from './maintanence-Photoroom.png';

const TARGET = new Date('2026-12-20T09:00:00+05:30').getTime();
const COLORS = ['#ff4d4d', '#ffd34d', '#4dff88', '#4db8ff', '#ff7ad9'];
const pad = (value) => String(value).padStart(2, '0');

function useCountdown() {
  const [left, setLeft] = useState(TARGET - Date.now());
  useEffect(() => {
    const timer = setInterval(() => setLeft(TARGET - Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return left;
}

function Snow() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let frame;
    let flakes = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * pixelRatio;
      canvas.height = height * pixelRatio;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const makeFlake = (startAbove = false) => ({
      x: Math.random() * width,
      y: startAbove ? -10 : Math.random() * height,
      radius: Math.random() * 3 + 1,
      velocity: Math.random() + 0.5,
      phase: Math.random() * Math.PI * 2,
      sway: Math.random() * 0.02 + 0.005,
    });

    resize();
    flakes = Array.from({ length: Math.min(160, Math.floor(width / 8) + 60) }, () => makeFlake());

    const draw = () => {
      context.clearRect(0, 0, width, height);
      context.fillStyle = '#fff';
      flakes.forEach((flake, index) => {
        flake.phase += flake.sway;
        if (!reduceMotion) flake.y += flake.velocity;
        flake.x += Math.sin(flake.phase) * 0.6;
        if (flake.y > height + 10 || flake.x < -10 || flake.x > width + 10) {
          flakes[index] = makeFlake(true);
          return;
        }
        context.globalAlpha = 0.55 + flake.radius / 8;
        context.beginPath();
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fill();
      });
      context.globalAlpha = 1;
      if (!reduceMotion) frame = requestAnimationFrame(draw);
    };

    draw();
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="maintenance-snow" aria-hidden="true" />;
}

function Lights() {
  const [width, setWidth] = useState(() => window.innerWidth);

  useEffect(() => {
    const resize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const segment = Math.max(110, width / 9);
  const count = Math.ceil(width / segment);
  const path = Array.from({ length: count }, (_, index) => {
    const start = index * segment;
    return ` Q${start + segment / 2},${8 + 34 * 1.8} ${(index + 1) * segment},8`;
  }).join('');
  const bulbs = [];
  let colorIndex = 0;

  for (let section = 0; section < count; section += 1) {
    for (let position = 1; position <= 4; position += 1) {
      const x = section * segment + (segment * position) / 5;
      if (x > width) continue;
      const t = (x % segment) / segment;
      const y = 8 + 4 * 34 * t * (1 - t) * 0.9 + 2;
      const color = COLORS[colorIndex % COLORS.length];
      bulbs.push(
        <div
          key={`${section}-${position}`}
          className="maintenance-bulb"
          style={{ left: x, top: y, background: color, '--bulb-color': color, animationDelay: `${-(colorIndex % 5) * 0.5}s` }}
        />,
      );
      colorIndex += 1;
    }
  }

  return (
    <div className="maintenance-lights" aria-hidden="true">
      <svg viewBox={`0 0 ${width} 90`} preserveAspectRatio="none">
        <path d={`M0,8${path}`} fill="none" stroke="#1d2433" strokeWidth="2.5" />
      </svg>
      {bulbs}
    </div>
  );
}

export default function MaintenancePage() {
  const left = useCountdown();
  const hours = Math.floor(left / 36e5);
  const minutes = Math.floor((left % 36e5) / 6e4);
  const seconds = Math.floor((left % 6e4) / 1e3);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'VibeCoding 2026 | Under Maintenance';
    return () => { document.title = previousTitle; };
  }, []);

  return (
    <>
      <style>{styles}</style>
      <div className="maintenance-stars" aria-hidden="true" />
      <Lights />
      <Snow />
      <main className="maintenance-main">
        <img className="maintenance-barrier" src={barrier} alt="Red and white road barrier with warning lights" />
        <h1>We’re under maintenance</h1>
        <p className="maintenance-lead">We’re making the site better. Please check back soon.</p>
        <section className="maintenance-when" aria-label="Scheduled reopening">
          <strong>Back tomorrow, 20 December 2026</strong>
          <span>Available from 9:00 AM</span>
          <div className="maintenance-countdown" aria-live="polite">
            {left <= 0 ? (
              <div className="maintenance-back"><b>We’re back. Refresh the page.</b></div>
            ) : (
              <>
                <div><b>{pad(hours)}</b><small>hours</small></div>
                <div><b>{pad(minutes)}</b><small>minutes</small></div>
                <div><b>{pad(seconds)}</b><small>seconds</small></div>
              </>
            )}
          </div>
        </section>
      </main>
      <div className="maintenance-ground" aria-hidden="true" />
    </>
  );
}

const styles = `
@import url("https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700&display=swap");
:root{--maintenance-text:#f4f7ff;--maintenance-muted:#b9c6e4}
html,body{margin:0;min-height:100%;background:#000}
body{font-family:'Source Serif 4',Georgia,'Times New Roman',serif;color:var(--maintenance-text);overflow-x:hidden;min-height:100vh}
.maintenance-stars{position:fixed;inset:0;pointer-events:none;background-image:radial-gradient(1.5px 1.5px at 12% 22%,#fff9,transparent),radial-gradient(1px 1px at 33% 12%,#fff8,transparent),radial-gradient(1.5px 1.5px at 58% 28%,#fff9,transparent),radial-gradient(1px 1px at 76% 14%,#fff8,transparent),radial-gradient(1.5px 1.5px at 90% 34%,#fff9,transparent),radial-gradient(1px 1px at 22% 46%,#fff7,transparent),radial-gradient(1px 1px at 67% 52%,#fff7,transparent)}
.maintenance-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5}
.maintenance-lights{position:fixed;top:0;left:0;right:0;height:90px;z-index:6;pointer-events:none}
.maintenance-lights svg{position:absolute;inset:0;width:100%;height:100%}
.maintenance-bulb{position:absolute;width:14px;height:20px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;transform:translate(-50%,0);animation:maintenance-glow 2.4s ease-in-out infinite}
.maintenance-bulb::before{content:"";position:absolute;left:50%;top:-5px;width:6px;height:6px;background:#2a2f3a;transform:translateX(-50%);border-radius:1px}
@keyframes maintenance-glow{0%,100%{opacity:1;box-shadow:0 0 14px 4px var(--bulb-color)}50%{opacity:.45;box-shadow:0 0 4px 1px var(--bulb-color)}}
.maintenance-main{position:relative;z-index:3;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:120px 20px 150px}
.maintenance-barrier{width:min(300px,62vw);height:auto;filter:drop-shadow(0 14px 22px rgba(0,0,0,.45))}
.maintenance-main h1{font-family:'Source Serif 4',Georgia,serif;font-weight:600;font-size:clamp(2.2rem,6.5vw,4rem);line-height:1.05;margin:8px 0 14px;letter-spacing:-.01em}
.maintenance-lead{font-size:clamp(1.05rem,2.4vw,1.3rem);color:var(--maintenance-muted);max-width:34ch;margin:0 auto 26px;line-height:1.5}
.maintenance-when{display:inline-block;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);border-radius:18px;padding:16px 26px;backdrop-filter:blur(6px)}
.maintenance-when strong{font-family:'Source Serif 4',Georgia,serif;font-weight:600;font-size:clamp(1.25rem,3.4vw,1.75rem);display:block}
.maintenance-when>span{color:var(--maintenance-muted);font-size:.98rem}
.maintenance-countdown{display:flex;gap:10px;justify-content:center;margin-top:16px}
.maintenance-countdown>div{min-width:64px;padding:8px 6px;border-radius:12px;background:rgba(255,255,255,.08)}
.maintenance-countdown b{display:block;font-family:'Source Serif 4',Georgia,serif;font-weight:600;font-size:1.6rem;font-variant-numeric:tabular-nums}
.maintenance-countdown small{color:var(--maintenance-muted);font-size:.78rem}
.maintenance-countdown .maintenance-back{min-width:0;padding:8px 14px}
.maintenance-countdown .maintenance-back b{font-size:1.1rem}
.maintenance-ground{position:fixed;left:-5%;right:-5%;bottom:0;height:90px;z-index:4;pointer-events:none;background:radial-gradient(60% 100% at 20% 100%,#eaf2ff 60%,transparent 61%),radial-gradient(70% 120% at 70% 100%,#c9d9f2 60%,transparent 61%),radial-gradient(50% 90% at 100% 100%,#eaf2ff 60%,transparent 61%)}
@media(max-width:480px){.maintenance-main{padding:105px 16px 125px}.maintenance-when{padding:14px 12px}.maintenance-countdown{gap:6px}}
@media(prefers-reduced-motion:reduce){.maintenance-bulb{animation:none}}
`;
