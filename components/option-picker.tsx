"use client";
import { BEADS, type BeadId } from "@/lib/beads";
import { completeSelection, isAvailable, optionsOf, priceOf, type Product, type ProductOption, type Selection } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export function Swatch({ finish, className }: { finish: string; className?: string }) {
  const [a, b] = BEADS[finish as BeadId].shades;
  return <span aria-hidden className={cn("block h-5 w-5 rounded-full border border-espresso/20", className)} style={{ background: `radial-gradient(circle at 35% 30%, #fff, ${a} 45%, ${b})` }} />;
}

/** One group of choices, built on real radio buttons so keyboard and screen readers just work. */
function OptionGroup({ product, option, sel, onChange, name, extra }: {
  product: Product; option: ProductOption; sel: Selection; onChange: (sel: Selection) => void; name: string; extra?: React.ReactNode;
}) {
  const current = option.values.find((v) => v.id === sel[option.id])!;
  if (option.id === "initial")
    return (
      <div>
        <label htmlFor={name} className="text-sm">{option.label}</label>
        <select id={name} value={current.id} onChange={(e) => onChange({ ...sel, initial: e.target.value })} className="mt-2 block h-11 w-24 border border-espresso/30 bg-transparent px-3 text-sm">
          {option.values.map((v) => <option key={v.id}>{v.id}</option>)}
        </select>
      </div>
    );
  return (
    <fieldset>
      <legend className="flex w-full items-baseline justify-between gap-3 text-sm">
        <span>
          {option.label}: <span className="text-taupe">{current.label}{current.hint && `, ${current.hint}`}</span>
        </span>
        {extra}
      </legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {option.values.map((v) => {
          const out = !isAvailable(product, { ...sel, [option.id]: v.id });
          return (
            <label
              key={v.id}
              className={cn(
                "relative flex min-h-11 cursor-pointer items-center gap-2 border border-espresso/25 px-4 text-sm transition-colors hover:border-espresso",
                "has-[:checked]:border-espresso has-[:checked]:bg-espresso/[0.04] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-espresso",
                out && "text-taupe line-through",
              )}
            >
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

export function OptionPicker({ product, sel, onChange, idPrefix, sizeExtra }: {
  product: Product; sel: Selection; onChange: (sel: Selection) => void; idPrefix: string; sizeExtra?: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      {optionsOf(product).map((o) => (
        <OptionGroup key={o.id} product={product} option={o} sel={completeSelection(product, sel)} onChange={onChange} name={`${idPrefix}-${o.id}`} extra={o.id === "size" ? sizeExtra : undefined} />
      ))}
    </div>
  );
}

/** Small dropdowns for the same options, for rows in the stack builder and in sets. */
export function OptionSelects({ product, sel, onChange, label, skip = [] }: {
  product: Product; sel: Selection; onChange: (sel: Selection) => void; label: string; skip?: string[];
}) {
  return (
    <>
      {optionsOf(product).filter((o) => !skip.includes(o.id)).map((o) => (
        <select
          key={o.id}
          aria-label={`${o.label} for ${label}`}
          value={sel[o.id]}
          onChange={(e) => onChange({ ...sel, [o.id]: e.target.value })}
          className="h-10 max-w-full border border-sand bg-transparent px-2 text-xs"
        >
          {o.values.map((v) => (
            <option key={v.id} value={v.id} disabled={!isAvailable(product, { ...sel, [o.id]: v.id })}>
              {o.id === "initial" ? `Letter ${v.label}` : v.label}
              {priceOf(product, { ...sel, [o.id]: v.id }) !== priceOf(product, sel) ? ` ($${priceOf(product, { ...sel, [o.id]: v.id })})` : ""}
            </option>
          ))}
        </select>
      ))}
    </>
  );
}
