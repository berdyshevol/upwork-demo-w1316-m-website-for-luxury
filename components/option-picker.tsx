"use client";
import { useId } from "react";
import { BEADS, type BeadId } from "@/lib/beads";
import { completeSelection, formatPrice, isAvailable, optionsOf, priceOf, type Product, type Selection } from "@/lib/catalog";
import type { OptionId } from "@/lib/options";
import { cn } from "@/lib/utils";

export function Swatch({ finish, className }: { finish: string; className?: string }) {
  const [a, b] = BEADS[finish as BeadId].shades;
  return <span aria-hidden className={cn("block h-5 w-5 rounded-full", className)} style={{ background: `radial-gradient(circle at 36% 28%, #fff 0 8%, ${b} 26%, ${a} 62%, color-mix(in srgb, ${a} 62%, #14211E))` }} />;
}

/** The metals a design is made in, as dots on a card. Real radio buttons in targets 44 px high. */
export function MetalDots({ product: p, value, onChange, onNear, small }: { product: Product; value?: string; onChange: (finish: string) => void; /** The pointer or the focus has reached a metal. */ onNear?: (finish: string) => void; small?: boolean }) {
  const name = useId(), finishes = optionsOf(p).find((o) => o.id === "finish")?.values ?? [];
  if (finishes.length < 2) return <span />;
  return (
    <fieldset className={cn("needs-js flex", small ? "-ml-[5px]" : "-ml-1")}>
      <legend className="sr-only">Metal for {p.name}</legend>
      {finishes.map((f) => (
        <label key={f.id} title={f.label} onPointerEnter={() => onNear?.(f.id)} className={cn("relative flex h-11 cursor-pointer items-center justify-center", small ? "w-6" : "w-7 sm:w-8")}>
          <input type="radio" name={name} checked={value === f.id} onChange={() => onChange(f.id)} onFocus={() => onNear?.(f.id)} className="peer sr-only" aria-label={BEADS[f.id as BeadId].label} />
          <Swatch finish={f.id} className={cn("ring-offset-2 ring-offset-page peer-checked:ring-1 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-ink", small && "h-3.5 w-3.5")} />
        </label>
      ))}
    </fieldset>
  );
}

/** One choice in a row of choices. */
export const chipClass = (on: boolean, struck = false) =>
  cn("inline-flex min-h-11 cursor-pointer items-center gap-2 rounded border px-4 transition-colors duration-150 disabled:cursor-not-allowed", on ? "border-ink bg-raised" : "border-edge hover:border-ink", struck && "text-soft line-through");
/** A choice without a box, on a product page: ink and an underline say which one is chosen. Its parent is the target, with the class "group". */
export const choiceClass = (on: boolean, out = false, off = false) =>
  cn("decoration-1 underline-offset-[6px] transition-colors duration-fast", on ? "text-ink underline" : "text-soft", out && (on ? "[text-decoration-line:underline_line-through]" : "line-through"), !on && !off && "group-hover:text-ink", off && "opacity-70");
export const fieldClass = "h-11 rounded border border-edge bg-transparent px-3";

/** Small dropdowns for the same options, for rows in the stack builder and in sets. */
export function OptionSelects({ product, sel, onChange, label, skip = [], open = [] }: { product: Product; sel: Selection; onChange: (sel: Selection, id: OptionId) => void; label: string; skip?: string[]; /** Not chosen yet: these read "Choose" and hold no value. */ open?: OptionId[] }) {
  return (
    <>
      {optionsOf(product).filter((o) => !skip.includes(o.id)).map((o) => (
        <select key={o.id} aria-label={`${o.label} for ${label}`} value={open.includes(o.id) ? "" : sel[o.id]} onChange={(e) => onChange({ ...sel, [o.id]: e.target.value }, o.id)} className={cn(fieldClass, "max-w-full text-sm")}>
          {open.includes(o.id) && <option value="" disabled>Choose{o.id === "initial" ? " a letter" : ` a ${o.label.toLowerCase()}`}</option>}
          {o.values.map((v) => {
            const next = { ...sel, [o.id]: v.id }, price = priceOf(product, next);
            return (
              <option key={v.id} value={v.id} disabled={!isAvailable(product, next)}>
                {o.id === "initial" ? `Letter ${v.label}` : v.label}{price !== priceOf(product, sel) ? ` (${formatPrice(price)})` : ""}
              </option>
            );
          })}
        </select>
      ))}
    </>
  );
}
