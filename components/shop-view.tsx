"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/catalog";
import { applyQuery, facetCounts, finishFor, parseQuery, queryString, SORTS, type FacetId, type Query, type SortId } from "@/lib/filters";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ProductCard } from "./product-card";

/** Filters, sorting and the grid. The URL always holds the full view, so it can be shared or reloaded. */
export function ShopView({ products }: { products: Product[] }) {
  const params = useSearchParams();
  const path = usePathname();
  const search = params.toString();
  const [query, setQuery] = useState(() => parseQuery(new URLSearchParams(search)));
  // Links and the back button change the address from outside. `search` arrives a moment late,
  // so read the address itself and never undo a newer tick.
  useEffect(() => setQuery(parseQuery(new URLSearchParams(window.location.search))), [search]);
  const shown = applyQuery(products, query);
  const facets = facetCounts(products, query);
  const { finish } = finishFor(query.chosen);

  const go = (next: Query) => {
    setQuery(next); // at once, so a tick never waits for the address bar
    window.history.replaceState(null, "", path + queryString(next));
  };
  const toggle = (facet: FacetId, id: string) => {
    const cur = query.chosen[facet] ?? [];
    go({ ...query, chosen: { ...query.chosen, [facet]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } });
  };
  const clear = () => go({ q: "", sort: query.sort, chosen: {} });
  const active = facets.flatMap((f) => f.values.filter((v) => query.chosen[f.id]?.includes(v.id)).map((v) => ({ facet: f.id, ...v })));
  const pieces = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-y border-sand py-2">
        <Sheet>
          <SheetTrigger className="flex min-h-11 items-center gap-2 text-sm">
            <svg viewBox="0 0 20 12" width="18" height="11" aria-hidden stroke="currentColor" fill="none"><path d="M0 2h20M0 10h20" /><circle cx="6" cy="2" r="1.6" fill="#F7F3EC" /><circle cx="14" cy="10" r="1.6" fill="#F7F3EC" /></svg>
            Filter{active.length > 0 && ` (${active.length})`}
          </SheetTrigger>
          <SheetContent side="left" className="p-0 sm:p-0">
            <SheetTitle className="px-6 pb-4 pt-6 font-serif text-3xl">Filter</SheetTitle>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6">
              {facets.map((f) => (
                <fieldset key={f.id} className="border-t border-sand py-4">
                  <legend className="float-left mb-1 w-full font-serif text-xl">{f.label}</legend>
                  <div className="clear-both">
                    {f.values.map((v) => {
                      const on = !!query.chosen[f.id]?.includes(v.id);
                      return (
                        <label key={v.id} className={`flex min-h-11 items-center gap-3 text-sm ${!v.count && !on ? "opacity-50" : "cursor-pointer"}`}>
                          <input type="checkbox" checked={on} disabled={!v.count && !on} onChange={() => toggle(f.id, v.id)} className="h-5 w-5 accent-espresso" />
                          {v.hex && <span aria-hidden className="h-5 w-5 rounded-full border border-espresso/20" style={{ background: v.hex }} />}
                          <span className="flex-1">{v.label}</span>
                          <span className="text-taupe">{v.count}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
            <div className="flex gap-3 border-t border-sand p-6">
              <button onClick={clear} disabled={!active.length} className="h-14 px-4 text-sm underline underline-offset-4 disabled:opacity-40">Clear all</button>
              <SheetClose className="h-14 flex-1 bg-espresso text-ivory">{shown.length ? `View ${pieces(shown.length)}` : "No matches"}</SheetClose>
            </div>
          </SheetContent>
        </Sheet>
        <p data-testid="result-count" role="status" className="hidden text-sm text-taupe sm:block">{pieces(shown.length)}</p>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-taupe">Sort</span>
          <select value={query.sort} onChange={(e) => go({ ...query, sort: e.target.value as SortId })} className="h-11 bg-transparent">
            {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
      </div>

      {(active.length > 0 || query.q) && (
        <div className="mt-4 flex flex-wrap items-center gap-2" data-testid="active-filters">
          {query.q && <Chip label={`“${query.q}”`} onRemove={() => go({ ...query, q: "" })} />}
          {active.map((v) => <Chip key={v.facet + v.id} label={v.label} onRemove={() => toggle(v.facet, v.id)} />)}
          <button onClick={clear} className="min-h-11 px-2 text-sm underline underline-offset-4">Clear</button>
        </div>
      )}

      {shown.length ? (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {shown.map((p) => <ProductCard key={p.slug} p={p} finish={finish} />)}
        </div>
      ) : (
        <div className="py-20 text-center">
          <p className="font-serif text-3xl">Nothing matches all of that</p>
          <button onClick={clear} className="mt-6 h-12 border border-espresso/40 px-8">Clear the filters</button>
        </div>
      )}
    </div>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button onClick={onRemove} aria-label={`Remove filter ${label}`} className="flex min-h-11 items-center gap-2 bg-linen px-4 text-sm hover:bg-sand/60">
      {label}<span aria-hidden>×</span>
    </button>
  );
}
