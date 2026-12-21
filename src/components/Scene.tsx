import type { CSSProperties } from "react";
import { Character } from "./Mascot";

const INK = "#1c1917";
const PAPER = "#fdfbf7";

/** Both students at one desk: open book, desk lamp, a glass of cha with steam. */
export function StudyScene({ className }: { className?: string }) {
  return (
    <svg className={`scene ${className ?? ""}`} viewBox="0 0 440 290" aria-hidden="true" focusable="false">
      {/* lamp light, behind everyone */}
      <path className="s-glow" d="M366 92 L246 238 L404 238 L412 112 Z" fill="#f6c35b" opacity=".2" />
      <g transform="translate(196 8) scale(.96)"><Character who="boy" mood="think" arms={false} /></g>
      <g transform="translate(20 20)"><Character who="girl" mood="read" arms={false} /></g>

      <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        {/* desk */}
        <path d="M-10 236 L450 236 L450 300 L-10 300 Z" fill="#b8432a" />
        <path d="M-10 250 L450 250" strokeWidth="3" />
        {/* open book in front of her */}
        <path d="M62 238 C80 220 104 220 122 232 C140 220 164 220 182 238 L188 250 C164 240 140 240 122 250 C104 240 80 240 56 250 Z" fill={PAPER} />
        <path d="M122 232 L122 250 M76 234 C90 228 102 230 112 236 M132 236 C142 230 154 228 168 234" strokeWidth="2.5" fill="none" />
        {/* lamp */}
        <path d="M414 236 L426 150 L396 84" fill="none" strokeWidth="13" />
        <path d="M414 236 L426 150 L396 84" fill="none" stroke="#e8e3da" strokeWidth="5" />
        <path d="M364 88 L410 58 L424 86 L378 116 Z" fill="#e8734a" />
        <path d="M394 238 L436 238 L430 228 L400 228 Z" fill="#e8e3da" />
        {/* cha */}
        <path d="M218 206 L250 206 L246 242 L222 242 Z" fill={PAPER} />
        <path d="M220.5 216 L247.5 216 L245 239 L223 239 Z" fill="#c9703a" strokeWidth="2" />
      </g>
      <g className="s-steam" stroke="#e8e3da" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M228 198 C222 190 234 184 228 174" /><path d="M241 198 C235 190 247 184 241 174" />
      </g>
    </svg>
  );
}

/** The pair greeting you, side by side. */
export function DuoScene({ className, oops = false }: { className?: string; oops?: boolean }) {
  return (
    <svg className={`scene ${className ?? ""}`} viewBox="-6 -10 352 262" aria-hidden="true" focusable="false">
      <g className="duo-boy" transform="translate(138 4)"><Character who="boy" mood={oops ? "oops" : "happy"} /></g>
      <g transform="translate(0 6)"><Character who="girl" mood={oops ? "oops" : "cheer"} /></g>
    </svg>
  );
}

// left %, size px, fall seconds, delay seconds (negative: already mid-fall on arrival)
const PETALS = [[6, 15, 13, -2], [17, 11, 17, -9], [29, 17, 12, -6], [41, 12, 16, -13], [54, 15, 14, -4], [66, 10, 18, -11], [78, 16, 13, -8], [90, 12, 15, -1]];

/** Krishnachura petals drifting down. Decoration only; hidden for reduced motion. */
export function Petals() {
  return (
    <div className="petals" aria-hidden="true">
      {PETALS.map(([left, size, fall, delay], i) => (
        <span key={i} style={{ left: `${left}%`, width: size, height: size * 1.25, "--fall": `${fall}s`, "--delay": `${delay}s` } as CSSProperties}><i /></span>
      ))}
    </div>
  );
}
