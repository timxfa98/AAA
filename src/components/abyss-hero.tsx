/**
 * Eigene, stilisierte Howling-Abyss-Illustration (SVG) – keine Riot-Assets.
 * Eisbrücke über dem Abgrund, Klippen, Lichtsäule und Schneetreiben.
 */
export function AbyssHero({ children }: { children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-gold-700/50 shadow-[0_30px_80px_-30px_rgb(10_200_185/0.35)]">
      <svg
        viewBox="0 0 1200 520"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
        aria-hidden
      >
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b1d36" />
            <stop offset="0.55" stopColor="#123a5c" />
            <stop offset="1" stopColor="#050f1c" />
          </linearGradient>
          <radialGradient id="mist" cx="0.62" cy="0.35" r="0.6">
            <stop offset="0" stopColor="#bfe9ff" stopOpacity="0.45" />
            <stop offset="1" stopColor="#bfe9ff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5ff0e0" stopOpacity="0" />
            <stop offset="0.4" stopColor="#5ff0e0" stopOpacity="0.85" />
            <stop offset="1" stopColor="#0ac8b9" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="cliffL" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2a4a6e" />
            <stop offset="1" stopColor="#07111f" />
          </linearGradient>
          <linearGradient id="bridge" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#1a3352" />
            <stop offset="0.5" stopColor="#3b5f86" />
            <stop offset="1" stopColor="#1a3352" />
          </linearGradient>
          <filter id="blur8"><feGaussianBlur stdDeviation="8" /></filter>
          <filter id="blur3"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>

        <rect width="1200" height="520" fill="url(#sky)" />
        <rect width="1200" height="520" fill="url(#mist)" />

        {/* ferne Berge */}
        <path d="M0 260 L120 170 L210 230 L320 120 L430 220 L520 150 L640 240 L760 140 L880 230 L990 130 L1100 210 L1200 160 L1200 330 L0 330Z" fill="#163556" opacity="0.7" />
        <path d="M0 300 L90 240 L200 290 L300 220 L420 300 L560 230 L700 300 L840 220 L960 290 L1080 240 L1200 280 L1200 360 L0 360Z" fill="#0f2843" opacity="0.85" />

        {/* Lichtsäule (Nexus-Leuchten) */}
        <rect x="860" y="0" width="16" height="330" fill="url(#beam)" filter="url(#blur3)" className="animate-glow" />
        <rect x="864" y="0" width="6" height="330" fill="#e6fffb" opacity="0.7" className="animate-glow" />
        <ellipse cx="868" cy="330" rx="70" ry="18" fill="#0ac8b9" opacity="0.35" filter="url(#blur8)" />

        {/* Klippen */}
        <path d="M0 520 L0 280 L70 300 L130 260 L210 330 L250 300 L300 380 L340 520Z" fill="url(#cliffL)" />
        <path d="M1200 520 L1200 260 L1130 300 L1060 270 L990 340 L940 320 L890 400 L860 520Z" fill="url(#cliffL)" />

        {/* Die Brücke (einzelne Lane) */}
        <path d="M180 420 L1020 300 L1040 330 L200 460Z" fill="url(#bridge)" />
        <path d="M180 420 L1020 300" stroke="#8fd8f5" strokeOpacity="0.5" strokeWidth="2" />
        <path d="M200 460 L1040 330" stroke="#050f1c" strokeWidth="3" />
        {/* Türme */}
        {[300, 520, 760].map((x, i) => {
          const y = 403 - (x - 180) * 0.143;
          return (
            <g key={x}>
              <rect x={x - 7} y={y - 46} width="14" height="46" fill="#2a4a6e" />
              <polygon points={`${x - 11},${y - 46} ${x + 11},${y - 46} ${x},${y - 64}`} fill="#c8aa6e" opacity="0.85" />
              <circle cx={x} cy={y - 52} r="4" fill={i === 2 ? "#ff5c6c" : "#5ff0e0"} className="animate-glow" />
            </g>
          );
        })}

        {/* Eisfunkeln */}
        {Array.from({ length: 28 }).map((_, i) => (
          <circle
            key={i}
            cx={(i * 197) % 1200}
            cy={(i * 89) % 480}
            r={(i % 3) + 0.8}
            fill="#e6f7ff"
            opacity={0.25 + ((i * 7) % 5) / 10}
          />
        ))}
        <rect width="1200" height="520" fill="url(#mist)" opacity="0.4" />
      </svg>
      <div className="absolute inset-0 bg-linear-to-t from-abyss-950 via-abyss-950/50 to-transparent" />
      <div className="relative px-6 pb-8 pt-28 sm:px-10 sm:pt-40">{children}</div>
    </section>
  );
}
