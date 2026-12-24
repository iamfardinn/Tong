// The AI tutor's face: a friendly cup of cha (original art, drawn here in SVG).
// Moods: idle (blinks, steam rises), listen (leans in while you type), think (looks up,
// steam swirls, dots), answer (talks), happy (hops with sparkles).
export type GuruMood = "idle" | "listen" | "think" | "answer" | "happy";

export function ChaGuru({ mood = "idle", size = 120, className }: { mood?: GuruMood; size?: number; className?: string }) {
  const mouth = {
    idle: "M52 81 Q60 87 68 81",
    listen: "M53 82 Q60 85 67 82",
    think: "M56 84 Q60 82 64 84",
    answer: "M52 80 Q60 92 68 80 Z",
    happy: "M49 79 Q60 94 71 79 Z",
  }[mood];
  return (
    <span className={`cg cg-${mood} ${className ?? ""}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 120 120" width={size} height={size}>
        <g className="cg-steam" fill="none" strokeLinecap="round" strokeWidth="3.2">
          <path d="M47 38 C41 30 53 24 47 14" />
          <path d="M60 36 C54 26 66 20 60 8" />
          <path d="M73 38 C67 30 79 24 73 14" />
        </g>
        <g className="cg-dots">
          <circle cx="94" cy="22" r="3.2" /><circle cx="103" cy="14" r="3.8" /><circle cx="113" cy="5" r="4.4" />
        </g>
        <g className="cg-sparks">
          <path d="M16 30 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" />
          <path d="M102 40 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" />
          <path d="M22 66 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2z" />
        </g>
        <g className="cg-body">
          <ellipse className="cg-saucer" cx="60" cy="104" rx="44" ry="8" />
          <path className="cg-handle" d="M94 58 C113 58 113 84 91 83" fill="none" strokeWidth="5.5" strokeLinecap="round" />
          <path className="cg-cup" d="M24 46 H96 L90 92 Q88 101 79 101 H41 Q32 101 30 92 Z" strokeWidth="3" strokeLinejoin="round" />
          <path className="cg-band" d="M25.6 54 H94.4 L93.5 61 H26.5 Z" />
          <ellipse className="cg-tea" cx="60" cy="46.5" rx="35" ry="5" strokeWidth="3" />
          <g className="cg-face">
            <g className="cg-eyes">
              <ellipse className="cg-eye" cx="46" cy="72" rx="4.2" ry="5.4" />
              <ellipse className="cg-eye" cx="74" cy="72" rx="4.2" ry="5.4" />
              <circle className="cg-glint" cx="47.4" cy="70" r="1.3" />
              <circle className="cg-glint" cx="75.4" cy="70" r="1.3" />
            </g>
            <ellipse className="cg-cheek" cx="38" cy="81" rx="5" ry="3" />
            <ellipse className="cg-cheek" cx="82" cy="81" rx="5" ry="3" />
            <path className="cg-mouth" d={mouth} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      </svg>
    </span>
  );
}
