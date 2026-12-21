// A cherry tree that blooms with today's study: bare at 0, full at the daily goal.
const TIPS = [[62, 92], [48, 108], [80, 74], [98, 60], [118, 50], [140, 46], [160, 54], [180, 66], [196, 82], [210, 100], [70, 118], [92, 92], [112, 78], [134, 70], [156, 78], [176, 94], [190, 114], [84, 110], [106, 100], [128, 92], [150, 98], [168, 112], [124, 32], [146, 30]];

export function BloomTree({ progress }: { progress: number }) {
  const open = Math.round(Math.min(1, progress) * TIPS.length);
  return (
    <svg className="bloom-tree" viewBox="0 0 260 220" aria-hidden="true">
      <ellipse cx="130" cy="206" rx="86" ry="9" fill="currentColor" opacity=".12" />
      <g className="bark" fill="none" strokeLinecap="round">
        <path d="M130 206 C124 176 138 156 128 128" strokeWidth="15" />
        <path d="M129 136 C112 118 92 112 64 98 M130 130 C132 104 124 82 122 50 M131 138 C152 122 176 112 204 98" strokeWidth="8" />
        <path d="M100 116 C92 100 88 88 82 76 M126 88 C136 72 142 58 146 36 M160 119 C166 100 172 84 180 68 M84 107 L50 110 M123 72 L100 60 M176 111 L192 114 M150 124 L152 98 M112 122 L108 100" strokeWidth="4" />
      </g>
      {TIPS.map(([x, y], i) => (
        // spread the order so blossoms open all over the crown, not left to right
        <g key={i} className={`blossom${(i * 7) % TIPS.length < open ? " open" : ""}`} style={{ transformOrigin: `${x}px ${y}px`, transitionDelay: `${i * 25}ms` }}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={x} cy={y - 8} rx="6.5" ry="9" fill={i % 3 ? "#f8c9d2" : "#ee9fb1"} transform={`rotate(${a + i * 20} ${x} ${y})`} />)}
          <circle cx={x} cy={y} r="3" fill="#a8321f" />
        </g>
      ))}
    </svg>
  );
}
