// The study buddy: an original chibi student drawn as ink line art.
// Colours are fixed (not theme tokens) so the character looks the same in
// light and dark mode, like a sticker.
const INK = "#1c1917";
const SKIN = "#f7f1e8";
const SHIRT = "#fbf9f5";
const RUST = "#9e3b24";

export type Mood = "happy" | "think" | "cheer";

export function Mascot({ mood = "happy", size = 120, face = false, className }: { mood?: Mood; size?: number; face?: boolean; className?: string }) {
  // "face" crops to the head, for avatars.
  const viewBox = face ? "14 4 92 98" : "0 0 120 150";
  const h = face ? size * (98 / 92) : size * (150 / 120);
  return (
    <svg className={className} width={size} height={h} viewBox={viewBox} aria-hidden="true" focusable="false">
      {/* body: shirt, collar, tie */}
      {!face && (
        <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
          <path d="M26 150 C26 120 40 104 60 104 C80 104 94 120 94 150 Z" fill={SHIRT} />
          <path d="M47 106 L60 123 L73 106" fill="none" />
          <path d="M57 121 L63 121 L65 140 L60 146 L55 140 Z" fill={RUST} strokeWidth="2" />
        </g>
      )}

      {/* side hair behind the face */}
      <path d="M24 60 C20 78 22 92 32 100 C28 86 28 72 31 60 Z M96 60 C100 78 98 92 88 100 C92 86 92 72 89 60 Z" fill={INK} />
      {/* head */}
      <circle cx="60" cy="62" r="37" fill={SKIN} stroke={INK} strokeWidth="3" />
      {/* spiky bangs + a cowlick */}
      <path
        d="M22 64 C18 30 40 13 62 14 C86 15 104 33 98 66 C96 58 94 53 90 49 L86 61 L80 45 L72 59 L66 43 L58 57 L52 43 L44 59 L40 47 L32 63 C30 57 28 53 26 51 Z"
        fill={INK}
      />
      <path d="M62 15 C59 5 68 0 75 4 C69 5 66 9 65 15 Z" fill={INK} />

      {/* blush */}
      <ellipse cx="38" cy="83" rx="6" ry="3" fill={RUST} opacity=".35" />
      <ellipse cx="82" cy="83" rx="6" ry="3" fill={RUST} opacity=".35" />

      {mood === "cheer" ? (
        <g stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none">
          {/* happy closed eyes */}
          <path d="M40 72 Q46 64 52 72" />
          <path d="M68 72 Q74 64 80 72" />
          {/* open shout */}
          <path d="M53 82 Q60 96 67 82 Z" fill={RUST} strokeWidth="2.5" strokeLinejoin="round" />
          {/* manga emphasis lines */}
          <path d="M15 36 L6 29 M11 54 L1 54 M105 36 L114 29 M109 54 L119 54" />
        </g>
      ) : (
        <g>
          {/* big anime eyes, looking up when thinking */}
          {[46, 74].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={mood === "think" ? 68 : 71} rx="6.5" ry="8.5" fill={INK} />
              <circle cx={x + 2.5} cy={mood === "think" ? 64 : 67.5} r="2.6" fill={SHIRT} />
              <circle cx={x - 2} cy={mood === "think" ? 71.5 : 75} r="1.2" fill={SHIRT} />
            </g>
          ))}
          {mood === "think" ? (
            <path d="M55 87 L64 85.5" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          ) : (
            <path d="M54 84 Q60 90 66 84" stroke={INK} strokeWidth="2.5" strokeLinecap="round" fill="none" />
          )}
        </g>
      )}

      {mood === "think" && (
        <g>
          {/* pencil tapping the chin */}
          {!face && (
            <g strokeLinecap="round">
              <path d="M74 98 L101 68" stroke={INK} strokeWidth="9" />
              <path d="M74 98 L101 68" stroke={RUST} strokeWidth="5" />
              <path d="M70.5 101.5 L74 98" stroke={INK} strokeWidth="5" />
            </g>
          )}
          {/* thought bubbles */}
          <circle cx="101" cy="34" r="3.5" fill={SHIRT} stroke={INK} strokeWidth="2" />
          <circle cx="108" cy="22" r="5.5" fill={SHIRT} stroke={INK} strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
