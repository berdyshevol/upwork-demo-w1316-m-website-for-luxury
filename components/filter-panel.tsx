"use client";
import type { facetCounts, FacetId, Query, SortId } from "@/lib/filters";
import { SORTS } from "@/lib/filters";
import { SIZE_CHART } from "@/lib/options";
import { sizeOfWrist } from "@/lib/wrist";
import { cn } from "@/lib/utils";

type Counts = ReturnType<typeof facetCounts>;
export interface PanelProps {
  query: Query;
  facets: Counts;
  saved: number | null;
  onSort: (sort: SortId) => void;
  onToggle: (facet: FacetId, id: string) => void;
  /** With a wrist saved there is one size worth asking for, so it is on or off. */
  onOnly: (facet: FacetId, id: string) => void;
}

/** Sorting and filters, the same in two frames: unfolded in the page on a desktop, in a sheet on a phone. */
export function FilterPanel({ query, facets, saved, onSort, onToggle, onOnly, sheet }: PanelProps & { sheet?: boolean }) {
  const of = (id: FacetId) => facets.find((f) => f.id === id)!;
  const row = cn("flex cursor-pointer items-center gap-3 has-[:disabled]:cursor-not-allowed has-[:disabled]:text-soft", sheet ? "min-h-12" : "min-h-11");
  const box = "h-5 w-5 shrink-0 accent-lacquer";
  const group = cn(sheet ? "border-t border-line py-4 first:border-t-0" : "min-w-0");
  const legend = "float-left w-full pb-1 font-medium";

  const tick = (facet: FacetId, v: { id: string; label: string; count: number }, change = onToggle) => {
    const on = !!query.chosen[facet]?.includes(v.id);
    return (
      <label key={v.id} className={row}>
        <input type="checkbox" checked={on} disabled={!v.count && !on} onChange={() => change(facet, v.id)} className={box} />
        <span className={cn(sheet && "flex-1")}>{v.label}</span>
        <span className="text-sm text-soft">{v.count}</span>
      </label>
    );
  };
  const list = (id: FacetId) => of(id).values.length > 1 && <fieldset className={group}><legend className={legend}>{of(id).label}</legend><div className="clear-both">{of(id).values.map((v) => tick(id, v))}</div></fieldset>;

  const own = saved === null || query.gift ? null : sizeOfWrist(saved).id;
  const sizes = of("size").values, only = sizes.filter((v) => v.id === own || query.chosen.size?.includes(v.id));
  return (
    <>
      <div className={cn(!sheet && "grid grid-cols-4 gap-x-10")}>
        <fieldset className={group}>
          <legend className={legend}>Sort</legend>
          <div className="clear-both">
            {SORTS.map((s) => (
              <label key={s.id} className={row}><input type="radio" name="sort" checked={query.sort === s.id} onChange={() => onSort(s.id)} className={box} /><span>{s.label}</span></label>
            ))}
          </div>
        </fieldset>
        {sizes.length > 0 && (
          <fieldset className={group}>
            <legend className={legend}>Wrist size</legend>
            <div className="clear-both">{own ? only.map((v) => tick("size", { ...v, label: `Only pieces made in ${SIZE_CHART.find((s) => s.id === v.id)!.label}` }, onOnly)) : sizes.map((v) => tick("size", v))}</div>
          </fieldset>
        )}
        {list("bead")}
        {list("price")}
      </div>
      <div className={cn(!sheet && "mt-6 grid gap-y-4 border-t border-line pt-6")}>
        {(["metal", "stone"] as const).map((id) => of(id).values.length > 0 && (
          <fieldset key={id} className={sheet ? group : undefined}>
            <legend className={legend}>{of(id).label}</legend>
            <div className={cn("clear-both", !sheet && "flex flex-wrap gap-x-5 [&>label]:gap-2")}>{of(id).values.map((v) => tick(id, v))}</div>
          </fieldset>
        ))}
      </div>
    </>
  );
}
