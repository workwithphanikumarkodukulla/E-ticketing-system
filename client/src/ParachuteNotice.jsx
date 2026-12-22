import { useState } from 'react';

/*
  Christmas parachute notice.
  A festive parachute rises from the bottom of the screen to the middle carrying
  a candy-cane board, waits, then floats up and away. The close button dismisses
  it at any time.
*/

const CANOPY = 'M8 90Q8 12 100 8Q192 12 192 90Q172 76 150 90Q125 76 100 90Q75 76 50 90Q28 76 8 90Z';
const FLAKES = Array.from({ length: 12 }, (_, i) => i);
const BULB_COLORS = ['#ff4d5a', '#ffd166', '#4ade80', '#5cc8ff', '#ff4d5a', '#ffd166', '#4ade80', '#5cc8ff'];

function Holly({ x, y, rotate = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <path d="M0 0Q-10 -9 -17 -2Q-10 5 0 0Z" fill="#1f9d55" />
      <path d="M0 0Q10 -9 17 -2Q10 5 0 0Z" fill="#17803f" />
      <circle cx="-3" cy="3" r="3.2" fill="#e63946" />
      <circle cx="3" cy="3" r="3.2" fill="#ff4d5a" />
      <circle cx="0" cy="6.5" r="3.2" fill="#d62839" />
    </g>
  );
}

export default function ParachuteNotice({
  message = 'Registrations close on December 31st',
  rise = 3.5,
  hold = 6,
  exit = 3,
}) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  const style = {
    '--pn-rise': `${rise}s`,
    '--pn-exit': `${exit}s`,
    '--pn-exit-delay': `${rise + hold}s`,
    '--pn-fade-delay': `${hold + 0.6}s`,
  };

  return (
    <>
      <style>{CSS}</style>
      <div
        className="pn-wrap"
        style={style}
        role="status"
        aria-live="polite"
        onAnimationEnd={(event) => {
          if (event.animationName === 'pn-exit' || event.animationName === 'pn-fade-out') setVisible(false);
        }}
      >
        <div className="pn-flakes" aria-hidden="true">
          {FLAKES.map((i) => (
            <i key={i} style={{ left: `${(i * 8.3) % 100}%`, animationDelay: `${(i % 5) * 0.55}s`, animationDuration: `${2.6 + (i % 4) * 0.5}s` }} />
          ))}
        </div>

        <div className="pn-sway">
          <svg className="pn-chute" viewBox="0 0 200 172" aria-hidden="true">
            <defs>
              <clipPath id="pn-canopy"><path d={CANOPY} /></clipPath>
              <linearGradient id="pn-shade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity=".22" />
                <stop offset=".55" stopColor="#fff" stopOpacity="0" />
                <stop offset="1" stopColor="#000" stopOpacity=".16" />
              </linearGradient>
            </defs>
            <g clipPath="url(#pn-canopy)">
              <rect x="0" y="0" width="200" height="100" fill="#d62839" />
              <rect x="25" y="0" width="30" height="100" fill="#ffffff" />
              <rect x="85" y="0" width="30" height="100" fill="#ffffff" />
              <rect x="145" y="0" width="30" height="100" fill="#ffffff" />
              <g fill="#f5b83d" fontFamily="Arial,sans-serif" fontSize="17" textAnchor="middle">
                <text x="40" y="58">★</text>
                <text x="100" y="40">★</text>
                <text x="160" y="58">★</text>
                <text x="100" y="72" fontSize="12">★</text>
              </g>
              <rect x="0" y="0" width="200" height="100" fill="url(#pn-shade)" />
            </g>
            <path d={CANOPY} fill="none" stroke="#ffd166" strokeWidth="2" />
            <path d="M8 90Q28 76 50 90Q75 76 100 90Q125 76 150 90Q172 76 192 90" fill="none" stroke="#1a8a47" strokeWidth="5" strokeLinecap="round" />
            <Holly x="8" y="88" rotate="-20" />
            <Holly x="50" y="88" />
            <Holly x="100" y="88" />
            <Holly x="150" y="88" />
            <Holly x="192" y="88" rotate="20" />
            <path d="M52 26Q100 -4 148 26Q132 17 118 24Q102 15 86 24Q68 17 52 26Z" fill="#fff" />
            <g fill="#fff">
              <circle cx="100" cy="8" r="7.5" />
              <circle cx="94" cy="5" r="4.5" />
              <circle cx="106" cy="5" r="4.5" />
            </g>
            <g stroke="#ffe9b0" strokeWidth="1.4" opacity=".95">
              <line x1="10" y1="90" x2="30" y2="170" />
              <line x1="55" y1="90" x2="30" y2="170" />
              <line x1="100" y1="90" x2="30" y2="170" />
              <line x1="100" y1="90" x2="170" y2="170" />
              <line x1="145" y1="90" x2="170" y2="170" />
              <line x1="190" y1="90" x2="170" y2="170" />
            </g>
          </svg>

          <div className="pn-board">
            <span className="pn-hat" aria-hidden="true" />
            <p className="pn-text">
              <small>🎄 LAST CALL</small>
              <span>{message}</span>
            </p>
            <button type="button" className="pn-close" aria-label="Close notice" onClick={() => setVisible(false)}>
              ×
            </button>
            <span className="pn-bulbs" aria-hidden="true">
              {BULB_COLORS.map((color, i) => <b key={i} style={{ '--c': color, animationDelay: `${(i % 4) * 0.4}s` }} />)}
            </span>
            <svg className="pn-sprig" viewBox="-22 -14 44 34" aria-hidden="true"><Holly x="0" y="0" rotate="-18" /></svg>
          </div>

          <div className="pn-gifts" aria-hidden="true">
            {[
              { left: '14%', body: '#e63946', ribbon: '#ffd166', delay: '0s' },
              { left: '74%', body: '#1f9d55', ribbon: '#ff4d5a', delay: '.7s' },
            ].map((gift) => (
              <svg key={gift.left} viewBox="0 0 30 44" style={{ left: gift.left, animationDelay: gift.delay }}>
                <line x1="15" y1="0" x2="15" y2="14" stroke="#ffe9b0" strokeWidth="1.5" />
                <rect x="3" y="16" width="24" height="24" rx="3" fill={gift.body} />
                <rect x="13" y="16" width="4" height="24" fill={gift.ribbon} />
                <rect x="3" y="25" width="24" height="4" fill={gift.ribbon} />
                <path d="M15 16Q8 7 6 13Q8 17 15 16ZM15 16Q22 7 24 13Q22 17 15 16Z" fill={gift.ribbon} />
              </svg>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

const CSS = `
.pn-wrap{
  position:fixed;z-index:100;top:50%;left:50%;width:min(88vw,350px);
  pointer-events:none;transform:translate(-50%,calc(50vh + 60%));
  animation:pn-rise var(--pn-rise) cubic-bezier(.22,.8,.3,1) forwards,
    pn-exit var(--pn-exit) cubic-bezier(.5,0,.8,.4) var(--pn-exit-delay) forwards;
}
.pn-sway{position:relative;transform-origin:50% 0;animation:pn-sway 2.6s ease-in-out infinite alternate}
.pn-chute{display:block;width:100%;height:auto;margin-bottom:-4px;filter:drop-shadow(0 8px 14px rgba(0,0,0,.4))}
.pn-flakes{position:absolute;inset:-30px -24px -10px;overflow:visible}
.pn-flakes i{position:absolute;top:-6%;width:5px;height:5px;border-radius:50%;background:#fff;opacity:.85;animation:pn-flake 3s linear infinite}
.pn-board{
  position:relative;display:flex;align-items:center;gap:12px;padding:14px 12px 16px 20px;
  border:5px solid transparent;border-radius:16px;
  background:linear-gradient(160deg,#1d4d39,#0f2b1f) padding-box,
    repeating-linear-gradient(45deg,#e63946 0 9px,#fff 9px 18px) border-box;
  color:#fff;box-shadow:0 14px 40px rgba(0,0,0,.5),0 0 30px rgba(255,209,102,.25);
  pointer-events:auto;
}
.pn-hat{
  position:absolute;top:-22px;left:-14px;width:38px;height:38px;transform:rotate(-18deg);
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath d='M8 46C14 22 30 8 52 12C46 22 48 34 58 46Z' fill='%23d62839'/%3E%3Crect x='4' y='42' width='58' height='13' rx='6.5' fill='%23fff'/%3E%3Ccircle cx='53' cy='11' r='7' fill='%23fff'/%3E%3C/svg%3E") center / contain no-repeat;
}
.pn-sprig{position:absolute;right:-10px;bottom:-12px;width:42px;height:auto;pointer-events:none}
.pn-text{flex:1;min-width:0;margin:0;font-family:'Space Grotesk',sans-serif}
.pn-text small{display:block;margin-bottom:4px;color:#ffd166;font:700 9px var(--mono,monospace);letter-spacing:.18em}
.pn-text span{display:block;font-size:clamp(14px,4vw,17px);font-weight:700;line-height:1.3;text-shadow:0 1px 0 rgba(0,0,0,.35)}
.pn-close{
  flex:none;display:grid;place-items:center;width:34px;height:34px;padding:0;
  border:2px solid #fff;border-radius:50%;background:#e63946;color:#fff;
  font:400 22px/1 Arial,sans-serif;cursor:pointer;transition:background .18s ease,transform .18s ease;
}
.pn-close:hover{background:#ff4d5a;transform:scale(1.1) rotate(90deg)}
.pn-close:focus-visible{outline:2px solid #ffd166;outline-offset:2px}
.pn-bulbs{position:absolute;left:18px;right:18px;bottom:-9px;display:flex;justify-content:space-between;pointer-events:none}
.pn-bulbs b{width:8px;height:11px;border-radius:50% 50% 50% 50%/30% 30% 70% 70%;background:var(--c);box-shadow:0 0 9px 2px var(--c);animation:pn-twinkle 1.6s ease-in-out infinite}
.pn-gifts{position:relative;height:0;pointer-events:none}
.pn-gifts svg{position:absolute;top:2px;width:26px;height:auto;transform-origin:50% 0;animation:pn-dangle 2s ease-in-out infinite alternate;filter:drop-shadow(0 3px 4px rgba(0,0,0,.4))}
@keyframes pn-rise{from{transform:translate(-50%,calc(50vh + 60%))}to{transform:translate(-50%,-50%)}}
@keyframes pn-exit{from{transform:translate(-50%,-50%)}to{transform:translate(-50%,calc(-50vh - 160%))}}
@keyframes pn-sway{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
@keyframes pn-dangle{from{transform:rotate(-12deg)}to{transform:rotate(12deg)}}
@keyframes pn-twinkle{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes pn-flake{from{transform:translate(0,0)}50%{transform:translate(10px,150px)}to{transform:translate(-6px,320px);opacity:0}}
@keyframes pn-fade-in{from{opacity:0}to{opacity:1}}
@keyframes pn-fade-out{from{opacity:1}to{opacity:0}}
@media(max-width:420px){.pn-board{padding:12px 10px 14px 16px;gap:10px;border-width:4px}.pn-hat{width:32px;height:32px;top:-18px;left:-10px}}
@media(prefers-reduced-motion:reduce){
  .pn-wrap{transform:translate(-50%,-50%);animation:pn-fade-in .6s ease forwards,pn-fade-out .6s ease var(--pn-fade-delay,6.6s) forwards}
  .pn-sway,.pn-gifts svg,.pn-bulbs b,.pn-flakes i{animation:none}
  .pn-flakes{display:none}
}
`;
