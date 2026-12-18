import React, { useEffect, useRef, useState } from "react";
import { Logo, src } from "./ui";

const captions = [
  "Kindling the birch hearth",
  "Heating the cedar sauna",
  "Untying the launch Stella",
  "First light at KALDRA",
];

function markEntered() {
  try {
    sessionStorage.setItem("kaldra.entered", "1");
  } catch {
    // ignore storage errors in restricted contexts
  }
}

function shouldAutostart() {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get("autostart") === "1") {
    markEntered();
    return true;
  }
  if (window.location.pathname && window.location.pathname !== "/") {
    return true;
  }
  try {
    if (sessionStorage.getItem("kaldra.entered") === "1") return true;
  } catch {
    // ignore
  }
  return false;
}

export function Loader() {
  const [pct, setPct] = useState(() => (shouldAutostart() ? 100 : 0));
  const [phase, setPhase] = useState(() =>
    shouldAutostart() ? "done" : "loading",
  ); // "loading" | "opening" | "done"
  const [gust, setGust] = useState(0);
  const [puffs, setPuffs] = useState([]);
  const boostRef = useRef(0);
  const finishedRef = useRef(shouldAutostart());
  const readyRef = useRef(false);

  useEffect(() => {
    if (shouldAutostart()) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced) {
      setPct(100);
      const t = setTimeout(() => setPhase("opening"), 180);
      const t2 = setTimeout(() => setPhase("done"), 480);
      return () => {
        clearTimeout(t);
        clearTimeout(t2);
      };
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src("cover");
    const imgDone = new Promise((res) => {
      if (img.complete) res();
      else {
        img.onload = res;
        img.onerror = res;
      }
    });
    const fontsDone = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.all([imgDone, fontsDone]).then(() => {
      readyRef.current = true;
    });

    const safety = setTimeout(() => {
      readyRef.current = true;
    }, 1200);

    const start = performance.now();
    const duration = 2200;
    let raf = 0;

    function tick(now) {
      if (finishedRef.current) return;
      const elapsed = now - start;
      const base = Math.min(1, elapsed / duration);
      const eased =
        base < 0.5 ? 2 * base * base : 1 - Math.pow(-2 * base + 2, 2) / 2;
      let next = Math.min(100, Math.round(eased * 100 + boostRef.current));

      if (next >= 96 && !readyRef.current) {
        next = 96;
      }

      setPct(next);

      if (next >= 100) {
        finishedRef.current = true;
        markEntered();
        setTimeout(() => setPhase("opening"), 200);
        setTimeout(() => setPhase("done"), 1020);
        return;
      }
      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(safety);
    };
  }, []);

  if (phase === "done") return null;

  const captionIndex = pct < 26 ? 0 : pct < 54 ? 1 : pct < 82 ? 2 : 3;

  const t = pct / 100;
  const sunX = 52 + t * 256;
  const sunY = 86 - Math.sin(t * Math.PI) * 52;
  const boatX = 36 + t * 282;

  function triggerGust(e) {
    if (phase !== "loading" || finishedRef.current) return;
    if (e.target.closest("button")) return;
    boostRef.current += 18;
    setGust((g) => g + 1);
    const id = Date.now() + Math.random();
    const x = e.clientX || window.innerWidth / 2;
    const y = e.clientY || window.innerHeight / 2;
    setPuffs((prev) => [...prev.slice(-4), { id, x, y }]);
    setTimeout(() => {
      setPuffs((prev) => prev.filter((p) => p.id !== id));
    }, 700);
  }

  function skip(e) {
    e.stopPropagation();
    if (finishedRef.current) return;
    finishedRef.current = true;
    markEntered();
    setPct(100);
    setPhase("opening");
    setTimeout(() => setPhase("done"), 820);
  }

  return (
    <div
      className={"mv-loader " + (phase === "opening" ? "mv-opening" : "")}
      role="status"
      aria-live="polite"
      aria-label="Loading KALDRA"
      onClick={triggerGust}
    >
      {/* Left & Right Douglas fir timber shutters */}
      <div className="mv-shutter mv-shutter-left" aria-hidden="true" />
      <div className="mv-shutter mv-shutter-right" aria-hidden="true" />

      {puffs.map((p) => (
        <span
          key={p.id}
          className="mv-puff"
          style={{ left: p.x, top: p.y }}
          aria-hidden="true"
        />
      ))}

      <div className="mv-loader-stage">
        <div className="mv-loader-brand">
          <Logo />
        </div>

        <div className="mv-scene" aria-hidden="true">
          <svg viewBox="0 0 360 148" fill="none">
            {/* Distant fjord mountain silhouette */}
            <path
              d="M16 106 L88 46 L142 84 L208 32 L274 78 L344 52 L344 106 Z"
              fill="#1b2a2f"
              fillOpacity="0.06"
              stroke="#1b2a2f"
              strokeOpacity="0.2"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />

            {/* Dotted Nordic sun arc */}
            <path
              d="M52 86 Q180 -12 308 86"
              stroke="#1b2a2f"
              strokeOpacity="0.2"
              strokeWidth="1.2"
              strokeDasharray="3 6"
              strokeLinecap="round"
            />

            {/* Rising Falu-red low Nordic sun */}
            <g transform={`translate(${sunX}, ${sunY})`}>
              <g className="mv-sun-rays">
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <line
                    key={deg}
                    x1="0"
                    y1="-16"
                    x2="0"
                    y2="-22"
                    stroke="#b83b28"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    transform={`rotate(${deg})`}
                  />
                ))}
              </g>
              <circle r="10.5" fill="#b83b28" />
            </g>

            {/* Horizon water line */}
            <line
              x1="18"
              y1="106"
              x2="342"
              y2="106"
              stroke="#1b2a2f"
              strokeOpacity="0.18"
              strokeWidth="1"
            />

            {/* Wake trail */}
            <path
              d={`M 24 114 Q ${(24 + boatX) / 2} 110 ${boatX - 12} 114`}
              stroke="#b83b28"
              strokeOpacity="0.55"
              strokeWidth="1.5"
              strokeDasharray="4 5"
              strokeLinecap="round"
            />

            {/* Varnished wooden fjord launch Stella */}
            <g transform={`translate(${boatX}, 106)`}>
              <g
                key={gust}
                className={"mv-boat " + (gust > 0 ? "mv-boat-hop" : "")}
              >
                <path
                  d="M-12 -3 L-8 -13 L7 -13 L11 -3 Z"
                  fill="#f7f6f2"
                  stroke="#1b2a2f"
                  strokeWidth="1.2"
                />
                <line
                  x1="-2"
                  y1="-13"
                  x2="-2"
                  y2="-3"
                  stroke="#1b2a2f"
                  strokeWidth="1"
                />
                <path d="M-18 -3 L19 -3 L14 6 L-14 6 Z" fill="#1b2a2f" />
                <line
                  x1="-15"
                  y1="1.2"
                  x2="15"
                  y2="1.2"
                  stroke="#f7f6f2"
                  strokeWidth="1.1"
                />
                <line
                  x1="-16"
                  y1="-3"
                  x2="-19"
                  y2="-15"
                  stroke="#1b2a2f"
                  strokeWidth="1.2"
                />
                <path d="M-19 -15 L-26 -12.5 L-19 -10 Z" fill="#b83b28" />
              </g>
            </g>

            {/* Calm fjord ripples */}
            <path
              className="mv-wave"
              d="M12 117 q16 -3 32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0"
              stroke="#10242e"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              className="mv-wave-slow"
              d="M28 127 q18 -2.5 36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0"
              stroke="#1b2a2f"
              strokeOpacity="0.32"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div className="mv-loader-meta">
          <p className="mv-loader-caption" key={captionIndex}>
            {captions[captionIndex]}
          </p>
          <span className="mv-loader-num">
            {String(pct).padStart(2, "0")}
          </span>
        </div>

        <div className="mv-loader-foot">
          <span className="mv-loader-hint">
            Tap anywhere for a fjord breeze
          </span>
          <button type="button" className="mv-loader-skip" onClick={skip}>
            Enter now
          </button>
        </div>
      </div>
    </div>
  );
}
