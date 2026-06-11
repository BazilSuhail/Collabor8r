import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { prefersReduced } from "../../utils/motion.js";

// Desktop-only animated panel for the login and register split layout.
// Colours belong to this panel only; the rest of the auth card keeps the app tokens.
const LOGIN_PHRASES = ["Something Beautiful", "the Next Innovation", "Our Global Community", "a Creative Future"];
const REGISTER_PHRASES = ["Build Bold Projects", "Empower your Team", "Join the Network", "Innovate Together"];

// One gradient for both panels: the Sign in button's ember (#e86640 -> #c94820 in .btn--ember) fading to black.
const HERO_BG = "bg-[linear-gradient(160deg,#e86640_0%,#c94820_35%,#140c09_70%,#000000_100%)]";
// Register panel: same stops, direction flipped by 180deg so the gradient runs the other way.
const HERO_BG_FLIPPED = "bg-[linear-gradient(340deg,#e86640_0%,#c94820_35%,#140c09_70%,#000000_100%)]";

export const LOGIN_HERO = {
  prefix: "Be a Part of",
  phrases: LOGIN_PHRASES,
  accent: "#FF4D24",
  shape: "triangle",
  side: "right",
};

export const REGISTER_HERO = {
  prefix: "Ready to",
  phrases: REGISTER_PHRASES,
  accent: "#C2410C",
  shape: "hexagon",
  side: "left",
};

// Typewriter: type, hold, erase, next phrase. Reduced motion shows the first phrase in full.
function useTypewriter(phrases) {
  const reduced = prefersReduced();
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [erasing, setErasing] = useState(false);

  useEffect(() => {
    if (reduced) return undefined;
    const full = phrases[index];
    let delay;
    let step;
    if (!erasing) {
      if (count < full.length) {
        delay = 80;
        step = () => setCount(count + 1);
      } else {
        delay = 2000;
        step = () => setErasing(true);
      }
    } else if (count > 0) {
      delay = 40;
      step = () => setCount(count - 1);
    } else {
      delay = 500;
      step = () => {
        setErasing(false);
        setIndex((i) => (i + 1) % phrases.length);
      };
    }
    const timer = setTimeout(step, delay);
    return () => clearTimeout(timer);
  }, [count, erasing, index, phrases, reduced]);

  return reduced ? phrases[0] : phrases[index].slice(0, count);
}

// Sized by the smaller of 20rem and 40% of the viewport height, so short screens do not overflow.
function Shape({ shape, accent }) {
  if (shape === "hexagon") {
    return (
      <svg viewBox="0 0 200 200" className="relative z-10 w-[min(20rem,40dvh)] h-[min(20rem,40dvh)]" fill="none" style={{ animation: "auth-spin 30s linear infinite" }}>
        <polygon points="100,25 165,62 165,138 100,175 35,138 35,62" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" fill="#FFFFFF" fillOpacity="0.08" />
        <line x1="100" y1="25" x2="100" y2="175" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.6" />
        <line x1="35" y1="62" x2="165" y2="138" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.4" />
        <line x1="165" y1="62" x2="35" y2="138" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 200" className="relative z-10 w-[min(20rem,40dvh)] h-[min(20rem,40dvh)]" fill="none" style={{ animation: "auth-spin 32s linear infinite reverse" }}>
      <polygon points="100,20 170,160 30,160" stroke={accent} strokeWidth="2" strokeLinejoin="round" fill={accent} fillOpacity="0.15" />
      <polygon points="100,50 150,145 50,145" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.5" strokeDasharray="4 4" fill="none" />
      <line x1="100" y1="20" x2="100" y2="160" stroke={accent} strokeWidth="1.5" strokeOpacity="0.6" />
      <line x1="30" y1="160" x2="150" y2="145" stroke={accent} strokeWidth="1.5" strokeOpacity="0.4" />
      <line x1="170" y1="160" x2="50" y2="145" stroke={accent} strokeWidth="1.5" strokeOpacity="0.4" />
    </svg>
  );
}

const STYLE = `
@keyframes auth-spin { to { transform: rotate(360deg); } }
@keyframes auth-blink { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .auth-hero * { animation: none !important; } }
`;

export default function AuthHero({ prefix, phrases, accent, shape, side }) {
  const shown = useTypewriter(phrases);

  return (
    <aside
      className={`auth-hero relative hidden lg:flex flex-col overflow-hidden rounded-[20px] self-stretch p-[40px] text-white ${side === "left" ? `${HERO_BG_FLIPPED} lg:order-first` : HERO_BG}`}
    >
      <style>{STYLE}</style>

      <Link
        to="/"
        className="absolute top-[32px] left-[32px] z-20 flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white text-xs font-semibold transition-colors border border-white/10"
      >
        <span aria-hidden="true">←</span>
        <span>Home</span>
      </Link>

      <div className="absolute inset-0 grid place-items-center pointer-events-none" aria-hidden="true">
        <Shape shape={shape} accent={accent} />
      </div>

      <div className="relative z-10 max-w-md mt-auto">
        <h2 className="text-4xl lg:text-5xl font-semibold leading-tight tracking-tight">
          {prefix} <br />
          <span className="inline-block min-h-[1.2em]" style={{ color: accent }}>
            {shown}
            <span
              className="inline-block w-[3px] h-[0.8em] ml-1 align-middle"
              style={{ backgroundColor: accent, animation: "auth-blink 0.8s steps(1) infinite" }}
              aria-hidden="true"
            />
          </span>
        </h2>
      </div>
    </aside>
  );
}
