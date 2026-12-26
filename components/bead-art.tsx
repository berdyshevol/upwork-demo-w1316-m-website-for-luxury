import type { Bracelet, ImageView } from "@/lib/catalog";

function Defs({ b }: { b: Bracelet }) {
  return (
    <defs>
      {b.palette.map((c, i) => (
        <radialGradient key={i} id={`g-${b.slug}-${i}`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="28%" stopColor={c} />
          <stop offset="100%" stopColor={c} />
        </radialGradient>
      ))}
    </defs>
  );
}

const q = (n: number) => Math.round(n * 100) / 100;

function fillFor(b: Bracelet, i: number) {
  // Accent (last palette colour) every 7th bead when the palette has a metal accent.
  const n = b.palette.length;
  const idx = i % 7 === 0 ? n - 1 : i % (n - 1 || 1);
  return `url(#g-${b.slug}-${idx})`;
}

/** Hand-drawn SVG "photography" of a bracelet. Deterministic per bracelet + view. */
export function BeadArt({ b, view = "ring", className }: { b: Bracelet; view?: ImageView; className?: string }) {
  const r = 2.4 + b.beadSize * 0.95;
  if (view === "line") {
    const count = Math.floor(360 / (r * 2.05));
    return (
      <svg viewBox="0 0 400 400" className={className} role="img" aria-label={`${b.name} laid flat`}>
        <Defs b={b} />
        <line x1="10" y1="200" x2="390" y2="200" stroke="#8C7B6B" strokeWidth="0.6" />
        {Array.from({ length: count }).map((_, i) => (
          <circle stroke="#2B231D" strokeOpacity={0.14} strokeWidth={0.6} key={i} cx={q(20 + r + i * r * 2.05)} cy={q(200)} r={q(r)} fill={fillFor(b, i)} />
        ))}
      </svg>
    );
  }
  if (view === "macro") {
    const R = 46;
    return (
      <svg viewBox="0 0 400 400" className={className} role="img" aria-label={`${b.name} bead detail`}>
        <Defs b={b} />
        {[0, 1, 2, 3].map((i) => (
          <circle stroke="#2B231D" strokeOpacity={0.14} strokeWidth={0.6} key={i} cx={q(60 + i * 94)} cy={q(210 - Math.sin(i * 0.9) * 22)} r={q(R)} fill={fillFor(b, i * 3 + (i === 2 ? 0 : 1))} />
        ))}
      </svg>
    );
  }
  const ringR = 128;
  const count = Math.floor((2 * Math.PI * ringR) / (r * 2.08));
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label={`${b.name} bracelet`}>
      <Defs b={b} />
      <ellipse cx="200" cy="330" rx="130" ry="10" fill="#2B231D" opacity="0.06" />
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * Math.PI * 2;
        return <circle stroke="#2B231D" strokeOpacity={0.14} strokeWidth={0.6} key={i} cx={q(200 + Math.cos(a) * ringR)} cy={q(195 + Math.sin(a) * ringR)} r={q(r)} fill={fillFor(b, i)} />;
      })}
    </svg>
  );
}

/** A stack drawn as bracelets on a wrist: tilted ellipses, one above another. */
export function StackArt({ items, className }: { items: Bracelet[]; className?: string }) {
  const shown = items.slice(0, 8);
  const unique = Array.from(new Map(shown.map((b) => [b.slug, b])).values());
  const gap = 26;
  const top = 200 - ((shown.length - 1) * gap) / 2;
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label="Your stack preview">
      {unique.map((b) => (
        <Defs key={b.slug} b={b} />
      ))}
      <rect x="128" y="20" width="144" height="360" rx="70" fill="#E9DCCB" />
      {shown.map((b, k) => {
        const r = 2.2 + b.beadSize * 0.85;
        const cy = top + k * gap;
        const count = Math.floor(560 / (r * 2.15));
        return (
          <g key={k}>
            {Array.from({ length: count }).map((_, i) => {
              const a = (i / count) * Math.PI * 2;
              const x = 200 + Math.cos(a) * 92;
              const y = cy + Math.sin(a) * 14;
              const front = Math.sin(a) > 0;
              return <circle stroke="#2B231D" strokeOpacity={0.14} strokeWidth={0.6} key={i} cx={q(x)} cy={q(y)} r={q(front ? r : r * 0.8)} opacity={front ? 1 : 0.5} fill={fillFor(b, i)} />;
            })}
          </g>
        );
      })}
    </svg>
  );
}
