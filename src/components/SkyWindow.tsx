// আকাশ দেখো's own sign: a round window (জানালা) with window bars, showing the sky as it is right now in
// Bangladesh: morning, day, sunset or night, with the sun or the moon and stars, a drifting cloud and a bird.
// Original art in SVG. Motion stops for people who prefer less motion.
import { useEffect, useState } from "react";
import { skySlot, type SkySlot } from "../data/sky";

const LOOK: Record<SkySlot, { sky: [string, string, string]; orb: string; orbY: number; cloud: string }> = {
  morning: { sky: ["#8fd3f4", "#c9ecf7", "#ffe8b8"], orb: "#fff1b0", orbY: 34, cloud: "#ffffff" },
  day: { sky: ["#3f9fe0", "#7cc4f0", "#cfeefc"], orb: "#ffe066", orbY: 16, cloud: "#ffffff" },
  sunset: { sky: ["#3b2a63", "#d9577a", "#ffb35c"], orb: "#ffd27a", orbY: 36, cloud: "#ffc3b0" },
  night: { sky: ["#070b1d", "#14214a", "#2b3a6e"], orb: "#f6f1d9", orbY: 15, cloud: "#56608f" },
};

/** The sky window. `fresh`: a small dot when new skies came in since the last look. */
export function SkyWindow({ size = 44, fresh = false, slot }: { size?: number; fresh?: boolean; slot?: SkySlot }) {
  const [now, setNow] = useState(() => slot ?? skySlot());
  useEffect(() => { if (slot) return; const t = setInterval(() => setNow(skySlot()), 5 * 60_000); return () => clearInterval(t); }, [slot]);
  const s = slot ?? now, L = LOOK[s];
  const id = `skw-${s}`;
  return (
    <span className={`sky-window sw-${s}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 48 48" width={size} height={size}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={L.sky[0]} /><stop offset=".6" stopColor={L.sky[1]} /><stop offset="1" stopColor={L.sky[2]} />
          </linearGradient>
          <clipPath id={`${id}-c`}><circle cx="24" cy="24" r="20" /></clipPath>
        </defs>
        <g clipPath={`url(#${id}-c)`}>
          <rect width="48" height="48" fill={`url(#${id})`} />
          {s === "night" && <g fill="#fff">{[[10, 14], [17, 9], [36, 12], [31, 20], [13, 24], [40, 26]].map(([x, y], i) => <circle key={i} className="sw-star" cx={x} cy={y} r=".9" style={{ animationDelay: `${i * 0.4}s` }} />)}</g>}
          {s === "night"
            ? <g><circle cx="33" cy={L.orbY} r="5" fill={L.orb} /><circle cx="35.5" cy={L.orbY - 1.5} r="4.3" fill={L.sky[0]} /></g>
            : <circle className="sw-sun" cx={s === "day" ? 33 : 30} cy={L.orbY} r={s === "day" ? 5 : 6} fill={L.orb} />}
          <g className="sw-cloud" fill={L.cloud} opacity={s === "night" ? 0.7 : 0.95}>
            <ellipse cx="14" cy="22" rx="7" ry="3" /><ellipse cx="18" cy="20" rx="4.5" ry="3.4" /><ellipse cx="11" cy="21" rx="3.5" ry="2.6" />
          </g>
          {s !== "night" && <path className="sw-bird" d="M26 27 q2 -2 4 0 q2 -2 4 0" fill="none" stroke="#2a2420" strokeWidth="1.1" strokeLinecap="round" />}
          {/* the ground: rooftops and a palm, like a Dhaka window */}
          <path d="M4 48 L4 37 L11 37 L11 33 L17 33 L17 38 L23 38 L23 35 L28 35 L28 39 L44 39 L44 48 Z" fill="#241f2e" />
          <path d="M37 39 L37 31 M37 31 q-4 -2 -6 1 M37 31 q4 -2.5 6 0.5 M37 31 q-1 -4 2 -5" stroke="#241f2e" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
        {/* window frame and bars */}
        <circle cx="24" cy="24" r="20.5" fill="none" stroke="#2a2420" strokeWidth="3" />
        <path d="M24 4 V44 M4 24 H44" stroke="#2a2420" strokeWidth="1.6" opacity=".55" />
      </svg>
      {fresh && <i className="sw-dot" />}
    </span>
  );
}
