"use client";
import { useId } from "react";
import { BEADS, type BeadId } from "@/lib/beads";
import { completeSelection, formatPrice, isAvailable, optionsOf, priceOf, type Product, type ProductOption, type Selection } from "@/lib/catalog";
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
export const fieldClass = "h-11 rounded border border-edge bg-transparent px-3";

/** One group of choices, built on real radio buttons so keyboard and screen readers just work. */
function OptionGroup({ product, option, sel, onChange, name }: { product: Product; option: ProductOption; sel: Selection; onChange: (sel: Selection) => void; name: string }) {
  const current = option.values.find((v) => v.id === sel[option.id])!;
  if (option.id === "initial")
    return (
      <div>
        <label htmlFor={name}>{option.label}</label>
        <select id={name} value={current.id} onChange={(e) => onChange({ ...sel, initial: e.target.value })} className={cn(fieldClass, "mt-3 block w-24")}>
          {option.values.map((v) => <option key={v.id}>{v.id}</option>)}
        </select>
      </div>
    );
  return (
    <fieldset>
      <legend>{option.label}: <span className="text-soft">{current.label}{current.hint && `, ${current.hint}`}</span></legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {option.values.map((v) => {
          const out = !isAvailable(product, { ...sel, [option.id]: v.id });
          return (
            <label key={v.id} className={cn(chipClass(v.id === current.id, out), "relative focus-inside")}>
              <input type="radio" name={name} value={v.id} checked={v.id === current.id} onChange={() => onChange({ ...sel, [option.id]: v.id })} className="sr-only" />
              {option.id === "finish" && <Swatch finish={v.id} />}
              {v.label}
              {out && <span className="sr-only"> (sold out)</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function OptionPicker({ product, sel, onChange, idPrefix, skip = [] }: { product: Product; sel: Selection; onChange: (sel: Selection) => void; idPrefix: string; skip?: string[] }) {
  return (
    <div className="space-y-6">
      {optionsOf(product).filter((o) => !skip.includes(o.id)).map((o) => (
        <OptionGroup key={o.id} product={product} option={o} sel={completeSelection(product, sel)} onChange={onChange} name={`${idPrefix}-${o.id}`} />
      ))}
    </div>
  );
}

/** Small dropdowns for the same options, for rows in the stack builder and in sets. */
export function OptionSelects({ product, sel, onChange, label, skip = [] }: { product: Product; sel: Selection; onChange: (sel: Selection) => void; label: string; skip?: string[] }) {
  return (
    <>
      {optionsOf(product).filter((o) => !skip.includes(o.id)).map((o) => (
        <select key={o.id} aria-label={`${o.label} for ${label}`} value={sel[o.id]} onChange={(e) => onChange({ ...sel, [o.id]: e.target.value })} className={cn(fieldClass, "max-w-full text-sm")}>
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
