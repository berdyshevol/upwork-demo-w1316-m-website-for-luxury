import { useId } from "react";
import { BEADS, type Bead } from "@/lib/beads";
import { lookOf, type Item, type Look, type Product, type Selection } from "@/lib/catalog";

export type ImageView = "ring" | "line" | "macro";
export const VIEWS: ImageView[] = ["ring", "line", "macro"];

const q = (n: number) => Math.round(n * 100) / 100;

/** Gradients for every shade in use. `id` keeps them unique per drawing. */
function useFills(beads: Bead[]) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const shades = [...new Map(beads.flatMap((b) => b.shades.map((s) => [s, b.surface] as const)))];
  const key = (shade: string) => `b${id}${shade.slice(1)}`;
  const shine = { metal: 0.9, pearl: 0.95, gloss: 0.7, matte: 0.25 };
  return {
    defs: (
      <defs>
        {shades.map(([c, surface]) => (
          <radialGradient key={c} id={key(c)} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={shine[surface]} />
            <stop offset="28%" stopColor={c} />
            <stop offset="100%" stopColor={c} />
          </radialGradient>
        ))}
      </defs>
    ),
    fill: (pattern: Bead[], i: number) => {
      const b = pattern[i % pattern.length];
      return `url(#${key(b.shades[(i * 7 + 3) % b.shades.length])})`;
    },
  };
}

const edge = { stroke: "#2B231D", strokeOpacity: 0.14, strokeWidth: 0.6 };

function Dot({ x, y, r, fill, opacity }: { x: number; y: number; r: number; fill: string; opacity?: number }) {
  return <circle {...edge} cx={q(x)} cy={q(y)} r={q(r)} fill={fill} opacity={opacity} />;
}

/** SVG drawing of one variant. Deterministic, so server and browser agree. */
export function LookArt({ look, view = "ring", className, decorative }: { look: Look; view?: ImageView; className?: string; decorative?: boolean }) {
  const { defs, fill } = useFills([...look.beads, look.metal]);
  const pattern = look.beads;
  const r = 2.4 + look.size * 0.95;
  const label = { ring: look.name, line: `${look.name}, laid flat`, macro: `${look.name}, bead detail` }[view];
  let drawing: React.ReactNode;

  if (view === "macro") {
    drawing = [0, 1, 2, 3].map((i) => (
      <Dot key={i} x={60 + i * 94} y={210 - Math.sin(i * 0.9) * 22} r={46} fill={fill(pattern, i + pattern.length * 2 - 2)} />
    ));
  } else if (view === "line") {
    const count = Math.floor(360 / (r * 2.05));
    drawing = (
      <>
        <line x1="10" y1="200" x2="390" y2="200" stroke="#8C7B6B" strokeWidth="0.6" />
        {Array.from({ length: count }, (_, i) => <Dot key={i} x={20 + r + i * r * 2.05} y={200} r={r} fill={fill(pattern, i)} />)}
      </>
    );
  } else if (look.category === "earrings") {
    drawing = [130, 270].map((cx) => {
      if (look.drop)
        return (
          <g key={cx}>
            <path d={`M${cx - 12} 120 q12 -34 24 0`} fill="none" stroke={look.metal.shades[0]} strokeWidth="3" />
            {[0, 1, 2, 3].map((i) => <Dot key={i} x={cx + 12} y={130 + i * 11} r={5} fill={fill([look.metal], i)} />)}
            <Dot x={cx + 12} y={194} r={24} fill={fill(pattern, 0)} />
          </g>
        );
      const n = Math.floor((2 * Math.PI * 52) / (r * 2.08));
      return (
        <g key={cx}>
          {Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2 - Math.PI / 2;
            return <Dot key={i} x={cx + Math.cos(a) * 52} y={195 + Math.sin(a) * 52} r={r} fill={fill(pattern, i)} />;
          })}
        </g>
      );
    });
  } else {
    // Rings are small, necklaces hang in an oval, bracelets are a circle.
    const [rx, ry, cy] = look.category === "rings" ? [58, 58, 195] : look.category === "necklaces" ? [112, 158, 200] : [128, 128, 195];
    const count = Math.floor((Math.PI * (rx + ry)) / (r * 2.08));
    drawing = (
      <>
        {look.category !== "necklaces" && <ellipse cx="200" cy={cy + ry + 7} rx={rx} ry={rx / 13} fill="#2B231D" opacity="0.06" />}
        {Array.from({ length: count }, (_, i) => {
          const a = (i / count) * Math.PI * 2;
          return <Dot key={i} x={200 + Math.cos(a) * rx} y={cy + Math.sin(a) * ry} r={r} fill={fill(pattern, i)} />;
        })}
        {look.letter && (
          <g>
            <circle {...edge} cx="200" cy={cy + ry + 20} r="19" fill={fill([look.metal], 0)} />
            <text x="200" y={cy + ry + 27} textAnchor="middle" fontSize="21" fill="#2B231D" style={{ fontFamily: "var(--font-serif)" }}>{look.letter}</text>
          </g>
        )}
      </>
    );
  }

  return (
    <svg viewBox="0 0 400 400" className={className} {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": label })}>
      {defs}
      {drawing}
    </svg>
  );
}

export function ProductArt({ product, sel, ...rest }: { product: Product; sel?: Selection; view?: ImageView; className?: string; decorative?: boolean }) {
  return <LookArt look={lookOf(product, sel)} {...rest} />;
}

/** A stack drawn as bracelets on a wrist: tilted ellipses, one above another. */
export function StackArt({ items, className, label = "Your stack preview" }: { items: Item[]; className?: string; label?: string }) {
  const looks = items.map((i) => lookOf(i.product, i.sel));
  const { defs, fill } = useFills([BEADS.yellow, ...looks.flatMap((l) => [...l.beads, l.metal])]);
  const gap = Math.min(26, 300 / Math.max(1, looks.length));
  const top = 200 - ((looks.length - 1) * gap) / 2;
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label={label}>
      {defs}
      <rect x="128" y="20" width="144" height="360" rx="70" fill="#E9DCCB" />
      {looks.map((look, k) => {
        const r = 2.2 + look.size * 0.85;
        const cy = top + k * gap;
        const count = Math.floor(560 / (r * 2.15));
        return (
          <g key={k}>
            {Array.from({ length: count }, (_, i) => {
              const a = (i / count) * Math.PI * 2;
              const front = Math.sin(a) > 0;
              return <Dot key={i} x={200 + Math.cos(a) * 92} y={cy + Math.sin(a) * 14} r={front ? r : r * 0.8} opacity={front ? 1 : 0.5} fill={fill(look.beads, i)} />;
            })}
          </g>
        );
      })}
    </svg>
  );
}
