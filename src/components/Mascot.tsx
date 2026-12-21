// The study buddies: two original students drawn as manga ink art.
// a girl with a bob and a krishnachura flower, and a boy with glasses.
// Colours are fixed (not theme tokens) and every figure has a cream sticker
// edge, so the characters read the same on paper and on dark panels.
// Moving parts carry m-* classes; the motion itself lives in styles.css.
const INK = "#1c1917";
const HAIR = "#2a211e";
const SHINE = "#7a5a4e";
const SKIN = "#fbe9d8";
const SHADE = "#eec9ae";
const SHIRT = "#fdfbf7";
const FOLD = "#d9d2c6";
const RUST = "#b8432a";
const EMBER = "#e8734a";
const EDGE = "#f7f1e8";

export type Mood = "happy" | "think" | "cheer" | "oops" | "read";
export type Who = "girl" | "boy";

const FACE = "M52 92 C52 126 74 148 100 153 C126 148 148 126 148 92 C148 54 126 40 100 40 C74 40 52 54 52 92 Z";
const BODY = "M44 246 C44 196 64 172 88 168 L112 168 C136 172 156 196 156 246 Z";
const HAIR_BACK: Record<Who, string> = {
  girl: "M100 16 C50 14 28 54 34 102 C37 128 38 144 28 160 C44 168 62 162 72 150 L128 150 C138 162 156 168 172 160 C162 144 163 128 166 102 C172 54 150 14 100 16 Z",
  boy: "M100 18 C56 16 36 48 41 92 C42 104 46 112 52 118 L148 118 C154 112 158 104 159 92 C164 48 144 16 100 18 Z",
};
const BANGS: Record<Who, string> = {
  girl: "M44 104 C34 50 60 20 100 20 C140 20 166 50 156 104 C150 96 147 86 146 74 C142 84 137 89 129 93 C131 82 129 71 124 62 C118 78 108 87 93 92 C98 82 99 73 96 63 C89 79 79 88 65 94 C67 86 67 78 65 72 C60 86 53 97 44 104 Z",
  boy: "M46 98 C34 74 40 50 50 42 L44 28 L64 31 L70 14 L88 24 L104 8 L114 23 L134 16 L136 33 L156 34 L150 48 C162 62 162 80 154 98 L148 76 L138 88 L132 66 L116 84 L108 62 L90 82 L84 64 L68 88 L62 72 L52 88 Z",
};

function Arm({ side, up }: { side: "l" | "r"; up?: boolean }) {
  const d = up ? "M144 200 L172 158" : "M142 204 L168 176";
  const [hx, hy] = up ? [177, 149] : [174, 168];
  return (
    <g transform={side === "l" ? "translate(200 0) scale(-1 1)" : undefined}>
      <g className={`m-arm m-arm-${side}`}>
        <path d={d} stroke={EDGE} strokeWidth="35" strokeLinecap="round" />
        <circle cx={hx} cy={hy} r="19" fill={EDGE} />
        <path d={d} stroke={INK} strokeWidth="25" strokeLinecap="round" />
        <path d={d} stroke={SHIRT} strokeWidth="18" strokeLinecap="round" />
        <g fill={SKIN} stroke={INK} strokeWidth="3" strokeLinejoin="round">
          {/* open palm: four fingers and a thumb */}
          <path d={`M${hx - 11} ${hy + 5} C${hx - 21} ${hy - 2} ${hx - 15} ${hy - 9} ${hx - 9} ${hy - 3} L${hx - 9} ${hy - 13} C${hx - 8} ${hy - 19} ${hx - 2} ${hy - 19} ${hx - 1} ${hy - 13} C${hx} ${hy - 21} ${hx + 7} ${hy - 20} ${hx + 7} ${hy - 12} C${hx + 10} ${hy - 16} ${hx + 15} ${hy - 13} ${hx + 13} ${hy - 7} C${hx + 14} ${hy + 6} ${hx + 7} ${hy + 14} ${hx - 2} ${hy + 13} C${hx - 7} ${hy + 12} ${hx - 10} ${hy + 9} ${hx - 11} ${hy + 5} Z`} />
        </g>
      </g>
    </g>
  );
}

function Eyes({ mood }: { mood: Mood }) {
  if (mood === "cheer")
    return (
      <g stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M66 110 Q78 95 90 110" />
        <path d="M110 110 Q122 95 134 110" />
      </g>
    );
  if (mood === "oops")
    return (
      <g stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M68 98 L87 107 L68 116" />
        <path d="M132 98 L113 107 L132 116" />
      </g>
    );
  // iris position gives the gaze: up when thinking, down when reading
  const dx = mood === "think" ? 3 : 0;
  const dy = mood === "think" ? -4 : mood === "read" ? 5 : 0;
  const lid = mood === "read" ? 94 : 86;
  return (
    <g className="m-eyes">
      {[78, 122].map((x) => (
        <g key={x}>
          <path d={`M${x - 13} 104 C${x - 11} 89 ${x + 11} 89 ${x + 13} 104 C${x + 11} 125 ${x - 11} 125 ${x - 13} 104 Z`} fill={SHIRT} />
          <ellipse cx={x + dx} cy={107 + dy} rx="9.5" ry="13" fill={INK} />
          <ellipse cx={x + dx} cy={113 + dy} rx="6.5" ry="6" fill={RUST} />
          <ellipse cx={x + dx} cy={115.5 + dy} rx="4" ry="2.6" fill={EMBER} />
          <circle cx={x + dx + 3.5} cy={101 + dy} r="4" fill={SHIRT} />
          <circle cx={x + dx - 4} cy={111 + dy} r="1.9" fill={SHIRT} />
          {/* heavy upper lash with an outer flick */}
          <path
            d={((s) => `M${x - 12 * s} 105 C${x - 9 * s} ${lid} ${x + 8 * s} ${lid - 1} ${x + 14 * s} 102 L${x + 18 * s} 98`)(x < 100 ? -1 : 1)}
            stroke={INK} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none"
          />
        </g>
      ))}
    </g>
  );
}

function Mouth({ mood }: { mood: Mood }) {
  if (mood === "cheer")
    return (
      <g>
        <path d="M86 125 Q100 128 114 125 C113 142 87 142 86 125 Z" fill={INK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M92 136 Q100 130 108 136 Q100 141 92 136 Z" fill={EMBER} />
      </g>
    );
  const d = mood === "oops" ? "M88 134 Q92 127 96 133 T104 133 T112 132" : mood === "think" ? "M96 131 Q101 126 106 131 Q101 137 96 131 Z" : mood === "read" ? "M95 132 Q100 135 105 132" : "M89 129 Q100 139 111 129";
  return <path d={d} stroke={INK} strokeWidth="3.4" strokeLinecap="round" fill="none" />;
}

/** One student as an SVG group in a 200 × 246 box, so scenes can place several. */
export function Character({ who = "girl", mood = "happy", arms = true }: { who?: Who; mood?: Mood; arms?: boolean }) {
  const waving = arms && (mood === "happy" || mood === "cheer");
  return (
    <g className={`m m-${mood}`} fill="none">
      {/* sticker edge */}
      <g fill={EDGE} stroke={EDGE} strokeWidth="13" strokeLinejoin="round">
        <path d={BODY} />
        <g className="m-head"><path d={HAIR_BACK[who]} /><path d={BANGS[who]} /><path d={FACE} /></g>
      </g>
      {waving && mood === "cheer" && <Arm side="l" up />}

      <g className="m-head"><path d={HAIR_BACK[who]} fill={HAIR} stroke={INK} strokeWidth="3" strokeLinejoin="round" /></g>

      {/* uniform */}
      <path d="M88 144 L88 172 Q100 184 112 172 L112 144 Z" fill={SHADE} stroke={INK} strokeWidth="3" />
      <path d={BODY} fill={SHIRT} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M62 246 C60 226 62 214 67 204 M138 246 C140 226 138 214 133 204" stroke={FOLD} strokeWidth="4" strokeLinecap="round" />
      {who === "girl" ? (
        // the crossed sash of a school uniform
        <g fill={RUST} stroke={INK} strokeWidth="3" strokeLinejoin="round">
          <path d="M72 173 L88 167 L112 218 L104 232 Z" />
          <path d="M128 173 L112 167 L88 218 L96 232 Z" />
        </g>
      ) : (
        <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
          <path d="M95 184 L105 184 L111 228 L100 240 L89 228 Z" fill={RUST} />
          <path d="M91 174 L109 174 L105 186 L95 186 Z" fill={RUST} />
          <path d="M86 165 L100 178 L82 192 L74 172 Z M114 165 L100 178 L118 192 L126 172 Z" fill={SHIRT} />
        </g>
      )}
      {waving && <Arm side="r" up={mood === "cheer"} />}

      <g className="m-head">
        <path d={FACE} fill={SKIN} stroke={INK} strokeWidth="3.5" />
        {/* shadow the hair throws on the forehead */}
        <path d="M54 88 C58 74 142 74 146 88 C140 98 132 92 126 88 C112 100 106 88 96 90 C84 100 72 92 66 96 C60 100 56 98 54 88 Z" fill={SHADE} />
        <g fill={EMBER} opacity=".45"><ellipse cx="66" cy="125" rx="9" ry="4.5" /><ellipse cx="134" cy="125" rx="9" ry="4.5" /></g>
        <g stroke={RUST} strokeWidth="2" strokeLinecap="round" opacity=".7"><path d="M62 127 L65 122 M68 127 L71 122 M129 127 L132 122 M135 127 L138 122" /></g>
        <Eyes mood={mood} />
        <path d="M100 119 L102 122" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <Mouth mood={mood} />
        {who === "boy" && (
          <g stroke={INK} strokeWidth="3.2">
            <rect x="60" y="88" width="35" height="35" rx="14" fill={SHIRT} fillOpacity=".14" />
            <rect x="105" y="88" width="35" height="35" rx="14" fill={SHIRT} fillOpacity=".14" />
            <path d="M95 103 Q100 99 105 103" />
          </g>
        )}
        <path d={BANGS[who]} fill={HAIR} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        {/* brows show through the hair, as in manga */}
        {mood === "think" && <path d="M66 86 Q77 77 89 81 M111 78 Q123 74 134 83" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />}
        {/* the shine band every manga head has */}
        <path d={who === "girl"
          ? "M58 58 C64 46 76 38 90 35 L86 43 L97 38 L98 44 L108 36 L114 42 L122 39 C134 43 141 50 144 58 C132 50 116 48 100 49 C84 49 70 51 58 58 Z"
          : "M60 54 C68 45 78 41 90 39 L88 46 L99 40 L104 46 L113 40 C126 42 136 47 142 54 C126 49 114 49 100 50 C84 50 72 50 60 54 Z"} fill={SHINE} />
        <path className="m-tuft" d="M98 22 C92 6 106 -4 120 2 C110 4 105 10 106 22 Z" fill={HAIR} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        {who === "girl" && (
          <g transform="translate(150 66)" stroke={INK} strokeWidth="2" className="m-flower">
            {[0, 72, 144, 216, 288].map((a) => (
              <path key={a} transform={`rotate(${a})`} d="M0 0 C-10 -5 -9 -18 0 -20 C9 -18 10 -5 0 0 Z" fill={a === 0 ? "#f6c35b" : EMBER} />
            ))}
            <circle r="3.5" fill={INK} stroke="none" />
          </g>
        )}
      </g>

      {mood === "think" && (
        <g strokeLinecap="round">
          <g className="m-pencil">
            <path d="M128 168 L170 118" stroke={EDGE} strokeWidth="21" />
            <path d="M128 168 L170 118" stroke={INK} strokeWidth="13" />
            <path d="M132 163 L168 120" stroke={RUST} strokeWidth="7" />
            <circle cx="149" cy="157" r="13" fill={SKIN} stroke={INK} strokeWidth="3" />
          </g>
          <g className="m-bubbles" fill={SHIRT} stroke={INK} strokeWidth="3">
            <circle cx="170" cy="46" r="5" /><circle cx="183" cy="26" r="9" />
          </g>
        </g>
      )}
      {mood === "oops" && <path className="m-sweat" d="M160 46 C152 60 153 70 161 71 C170 70 169 59 160 46 Z" fill="#bcd9e6" stroke={INK} strokeWidth="3" strokeLinejoin="round" />}
      {mood === "cheer" && (
        <g className="m-lines" stroke={RUST} strokeWidth="5" strokeLinecap="round"><path d="M22 36 L8 24 M178 36 L192 24 M40 14 L32 0 M160 14 L168 0" /></g>
      )}
    </g>
  );
}

export function Mascot({ mood = "happy", who = "girl", size = 120, face = false, className }: { mood?: Mood; who?: Who; size?: number; face?: boolean; className?: string }) {
  // "face" crops to the head, for avatars. The box has headroom for the tuft and waving hands.
  const [x, y, w, h] = face ? [22, 6, 156, 156] : [-6, -8, 212, 254];
  return (
    <svg className={`mascot ${className ?? ""}`} width={size} height={size * (h / w)} viewBox={`${x} ${y} ${w} ${h}`} aria-hidden="true" focusable="false">
      <Character who={who} mood={mood} arms={!face} />
    </svg>
  );
}
