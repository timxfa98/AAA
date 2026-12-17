/**
 * Eigene, stilisierte Howling-Abyss-Illustration (SVG) – keine Riot-Assets.
 * Eine einzige verschneite Steinbrücke (die ARAM-Lane) führt in Perspektive über den Abgrund
 * zum gegnerischen Nexus-Kristall. Türme beider Teams, ein Heal-Relikt, Freljord-Ruinen,
 * Nordlicht und Schneetreiben.
 */

// Perspektive der Lane: s = 1 (vorne, unterer Bildrand) … s → 0 (Horizont/Fluchtpunkt)
const HORIZON = 250;
const NEAR = 560;
const lane = (s: number) => ({
  y: HORIZON + (NEAR - HORIZON) * s,
  cx: 850 - 70 * s,
  half: 14 + 300 * s,
});

const STONES = Array.from({ length: 16 }, (_, k) => 0.88 ** k);
const SNOW = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 173) % 1200,
  y: (i * 97 + (i % 7) * 31) % 520,
  r: (i % 4) * 0.55 + 0.7,
  o: 0.35 + ((i * 7) % 6) / 10,
}));

/** Turm (Kristall auf Steinsockel), Größe skaliert mit der Tiefe */
function Tower({ s, side, team }: { s: number; side: -1 | 1; team: "blue" | "red" }) {
  const { y, cx, half } = lane(s);
  const x = cx + side * (half + 18 * s + 4);
  const h = 250 * s;
  const w = 42 * s;
  const glow = team === "blue" ? "#5ff0e0" : "#ff6b7a";
  return (
    <g>
      <ellipse cx={x} cy={y} rx={w * 1.1} ry={w * 0.28} fill="#000" opacity="0.35" />
      <polygon
        points={`${x - w / 2},${y} ${x - w / 3},${y - h * 0.72} ${x + w / 3},${y - h * 0.72} ${x + w / 2},${y}`}
        fill="url(#towerStone)"
      />
      <rect x={x - w * 0.42} y={y - h * 0.76} width={w * 0.84} height={h * 0.06} fill="#c8aa6e" opacity="0.8" />
      <polygon
        points={`${x},${y - h} ${x + w * 0.22},${y - h * 0.86} ${x},${y - h * 0.76} ${x - w * 0.22},${y - h * 0.86}`}
        fill={glow}
        className="animate-glow"
      />
      <circle cx={x} cy={y - h * 0.87} r={w * 0.7} fill={glow} opacity="0.25" filter="url(#blur6)" />
      {/* Schneekappe */}
      <path d={`M${x - w * 0.42} ${y - h * 0.76} q${w * 0.42} ${-w * 0.25} ${w * 0.84} 0`} fill="#eaf6ff" opacity="0.85" />
    </g>
  );
}

/** Zerbrochene Säule (Freljord-Ruine) */
function Pillar({ x, y, h, w, tilt = 0 }: { x: number; y: number; h: number; w: number; tilt?: number }) {
  return (
    <g transform={`rotate(${tilt} ${x} ${y})`}>
      <rect x={x - w / 2} y={y - h} width={w} height={h} fill="url(#towerStone)" />
      <polygon points={`${x - w / 2},${y - h} ${x + w / 2},${y - h - w * 0.5} ${x + w / 2},${y - h}`} fill="#1a3352" />
      <rect x={x - w / 2 - 3} y={y - h - 2} width={w * 0.7} height={5} rx={2} fill="#eaf6ff" opacity="0.8" />
      <rect x={x - w / 2 - 4} y={y - 8} width={w + 8} height={8} fill="#1a3352" />
    </g>
  );
}

export function AbyssHero({ children }: { children?: React.ReactNode }) {
  const near = lane(1);
  const far = lane(0.04);
  const nexus = lane(0.07);
  const relic = lane(0.42);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-gold-700/50 shadow-[0_30px_80px_-30px_rgb(10_200_185/0.35)]">
      <svg
        viewBox="0 0 1200 520"
        preserveAspectRatio="xMaxYMid slice"
        className="absolute inset-0 size-full"
        aria-hidden
      >
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#040d1d" />
            <stop offset="0.45" stopColor="#0c2a4a" />
            <stop offset="0.75" stopColor="#1d5278" />
            <stop offset="1" stopColor="#0a1e36" />
          </linearGradient>
          <linearGradient id="aurora" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2ee59d" stopOpacity="0" />
            <stop offset="0.3" stopColor="#2ee59d" stopOpacity="0.55" />
            <stop offset="0.65" stopColor="#5ff0e0" stopOpacity="0.45" />
            <stop offset="1" stopColor="#7b8cff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="moonGlow">
            <stop offset="0" stopColor="#eaf6ff" stopOpacity="0.7" />
            <stop offset="1" stopColor="#eaf6ff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="abyss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9fd6f0" stopOpacity="0.55" />
            <stop offset="0.35" stopColor="#245a82" stopOpacity="0.6" />
            <stop offset="1" stopColor="#01060d" />
          </linearGradient>
          <linearGradient id="lanePath" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#3a5d80" />
            <stop offset="0.6" stopColor="#5c83a6" />
            <stop offset="1" stopColor="#a9cde4" />
          </linearGradient>
          <linearGradient id="laneSide" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f3a5a" />
            <stop offset="1" stopColor="#050f1c" />
          </linearGradient>
          <linearGradient id="towerStone" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#1d3654" />
            <stop offset="0.5" stopColor="#4a6f94" />
            <stop offset="1" stopColor="#172c46" />
          </linearGradient>
          <linearGradient id="cliff" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4b7398" />
            <stop offset="0.25" stopColor="#1f3d5e" />
            <stop offset="1" stopColor="#040b16" />
          </linearGradient>
          <radialGradient id="relicGlow">
            <stop offset="0" stopColor="#b6ffd9" />
            <stop offset="0.35" stopColor="#2ee59d" stopOpacity="0.8" />
            <stop offset="1" stopColor="#2ee59d" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="nexusGlow">
            <stop offset="0" stopColor="#ff9aa5" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ff5c6c" stopOpacity="0" />
          </radialGradient>
          <filter id="blur6"><feGaussianBlur stdDeviation="6" /></filter>
          <filter id="blur14"><feGaussianBlur stdDeviation="14" /></filter>
        </defs>

        {/* Himmel, Mond, Nordlicht */}
        <rect width="1200" height="520" fill="url(#sky)" />
        <circle cx="250" cy="95" r="110" fill="url(#moonGlow)" />
        <circle cx="250" cy="95" r="30" fill="#eef8ff" />
        <circle cx="240" cy="88" r="6" fill="#d3e6f2" />
        <circle cx="262" cy="104" r="4" fill="#d3e6f2" />
        <path d="M-40 120 C 180 40, 360 150, 600 70 S 1000 20, 1260 90 L1260 130 C 1000 70, 820 140, 600 120 S 180 100, -40 170Z" fill="url(#aurora)" filter="url(#blur14)" opacity="0.8" />
        <path d="M200 60 C 420 0, 620 90, 860 30 S 1120 40, 1260 10 L1260 40 C 1080 70, 900 70, 860 60 S 420 40, 200 95Z" fill="url(#aurora)" filter="url(#blur6)" opacity="0.45" />

        {/* ferne Gebirge mit Schneekappen */}
        <path d="M0 250 L90 175 L160 215 L260 140 L360 225 L470 160 L560 230 L660 150 L760 235 L860 175 L960 240 L1060 160 L1200 230 L1200 300 L0 300Z" fill="#17395c" />
        <path d="M90 175 L115 196 L100 192 L80 200 Z M260 140 L292 170 L270 164 L248 176 L236 162 Z M470 160 L500 186 L478 182 L455 190 Z M660 150 L690 176 L668 171 L646 180 L640 168 Z M1060 160 L1092 186 L1070 180 L1046 190 Z" fill="#dff1fb" opacity="0.85" />
        <path d="M0 285 L120 240 L230 275 L340 235 L450 280 L580 245 L700 282 L820 240 L940 278 L1060 248 L1200 270 L1200 320 L0 320Z" fill="#0f2b48" />

        {/* Abgrund mit aufsteigendem Nebel */}
        <rect y={HORIZON - 10} width="1200" height={520 - HORIZON + 10} fill="url(#abyss)" />
        <ellipse cx="600" cy="300" rx="700" ry="40" fill="#cdeaf8" opacity="0.18" filter="url(#blur14)" />

        {/* Klippen links und rechts mit Ruinen */}
        <path d="M0 520 L0 300 L60 290 L120 318 L170 300 L240 340 L300 330 L350 380 L400 520Z" fill="url(#cliff)" />
        <path d="M0 300 L60 290 L120 318 L170 300 L240 340 L300 330 L310 340 L240 352 L170 312 L120 330 L60 302 L0 312Z" fill="#eaf6ff" opacity="0.75" />
        <path d="M1200 520 L1200 290 L1150 284 L1100 300 L1060 296 L1040 330 L1080 520Z" fill="url(#cliff)" />
        <path d="M1200 290 L1150 284 L1100 300 L1060 296 L1052 310 L1100 312 L1150 296 L1200 302Z" fill="#eaf6ff" opacity="0.75" />
        <Pillar x={70} y={300} h={120} w={26} />
        <Pillar x={150} y={312} h={70} w={22} tilt={-8} />
        <Pillar x={1150} y={290} h={95} w={24} tilt={6} />
        {/* Eiszapfen */}
        {[300, 318, 336].map((x, i) => (
          <polygon key={x} points={`${x},${336 + i * 6} ${x + 8},${336 + i * 6} ${x + 4},${372 + i * 10}`} fill="#bfe6f7" opacity="0.6" />
        ))}

        {/* Bogenpfeiler unter der Brücke */}
        {[0.75, 0.45, 0.25, 0.14].map((s) => {
          const { y, cx, half } = lane(s);
          const depth = 260 * s;
          return (
            <path
              key={s}
              d={`M${cx - half * 0.9} ${y + 6 * s} L${cx - half * 0.75} ${y + depth} L${cx - half * 0.35} ${y + depth} Q${cx} ${y + depth * 0.35} ${cx + half * 0.35} ${y + depth} L${cx + half * 0.75} ${y + depth} L${cx + half * 0.9} ${y + 6 * s}Z`}
              fill="url(#laneSide)"
              opacity="0.9"
            />
          );
        })}

        {/* Die Lane: eine einzige Brücke */}
        <polygon
          points={`${near.cx - near.half},${near.y} ${far.cx - far.half},${far.y} ${far.cx + far.half},${far.y} ${near.cx + near.half},${near.y}`}
          fill="url(#lanePath)"
        />
        {/* Steinplatten */}
        {STONES.map((s) => {
          const { y, cx, half } = lane(s);
          return <line key={s} x1={cx - half} y1={y} x2={cx + half} y2={y} stroke="#20405f" strokeOpacity="0.55" strokeWidth={Math.max(0.6, 3 * s)} />;
        })}
        {[-0.5, 0, 0.5].map((f) => (
          <line
            key={f}
            x1={near.cx + f * near.half}
            y1={near.y}
            x2={far.cx + f * far.half}
            y2={far.y}
            stroke="#20405f"
            strokeOpacity="0.35"
            strokeWidth="2"
          />
        ))}
        {/* Schneeverwehungen am Rand und Brüstungen */}
        {[-1, 1].map((side) => (
          <g key={side}>
            <polygon
              points={`${near.cx + side * near.half},${near.y} ${far.cx + side * far.half},${far.y} ${far.cx + side * far.half * 0.6},${far.y} ${near.cx + side * near.half * 0.72},${near.y}`}
              fill="#eef8ff"
              opacity="0.55"
            />
            <polygon
              points={`${near.cx + side * near.half},${near.y} ${far.cx + side * far.half},${far.y} ${far.cx + side * (far.half + 2)},${far.y - 3} ${near.cx + side * (near.half + 22)},${near.y - 46}`}
              fill="url(#towerStone)"
            />
            <polygon
              points={`${far.cx + side * (far.half + 2)},${far.y - 3} ${near.cx + side * (near.half + 22)},${near.y - 46} ${near.cx + side * (near.half + 26)},${near.y - 54} ${far.cx + side * (far.half + 2)},${far.y - 4}`}
              fill="#eef8ff"
              opacity="0.9"
            />
          </g>
        ))}

        {/* Gegnerischer Nexus am Ende der Lane */}
        <circle cx={nexus.cx} cy={nexus.y - 30} r="60" fill="url(#nexusGlow)" className="animate-glow" />
        <polygon
          points={`${nexus.cx},${nexus.y - 58} ${nexus.cx + 13},${nexus.y - 30} ${nexus.cx},${nexus.y - 4} ${nexus.cx - 13},${nexus.y - 30}`}
          fill="#ff7d8a"
          stroke="#ffd0d5"
          strokeWidth="1.5"
        />
        <rect x={nexus.cx - 26} y={nexus.y - 6} width="52" height="8" rx="2" fill="#2a4a6e" />

        {/* Türme: hinten rot (Gegner), vorne türkis (eigenes Team) */}
        <Tower s={0.11} side={-1} team="red" />
        <Tower s={0.17} side={1} team="red" />
        <Tower s={0.33} side={-1} team="blue" />
        <Tower s={0.62} side={1} team="blue" />

        {/* Heal-Relikt auf der Lane */}
        <circle cx={relic.cx - relic.half * 0.45} cy={relic.y - 14} r="34" fill="url(#relicGlow)" className="animate-glow" />
        <g transform={`translate(${relic.cx - relic.half * 0.45} ${relic.y - 14})`}>
          <rect x="-3" y="-9" width="6" height="18" rx="1.5" fill="#f2fff8" />
          <rect x="-9" y="-3" width="18" height="6" rx="1.5" fill="#f2fff8" />
        </g>
        <ellipse cx={relic.cx - relic.half * 0.45} cy={relic.y} rx="16" ry="4" fill="#2ee59d" opacity="0.35" />

        {/* Schneetreiben */}
        {SNOW.map((f, i) => (
          <circle key={i} cx={f.x} cy={f.y} r={f.r} fill="#f2faff" opacity={f.o} />
        ))}
      </svg>
      <div className="absolute inset-0 bg-linear-to-t from-abyss-950 via-abyss-950/40 to-transparent" />
      <div className="absolute inset-y-0 left-0 w-1/2 bg-linear-to-r from-abyss-950/60 to-transparent" />
      <div className="relative px-6 pb-8 pt-32 sm:px-10 sm:pt-48">{children}</div>
    </section>
  );
}
