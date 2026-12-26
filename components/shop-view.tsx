"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { BeadId } from "@/lib/beads";
import { BEADS } from "@/lib/beads";
import { CATEGORIES, type Product } from "@/lib/catalog";
import { countWords, goesWith, isSmall, nothingWords, pieces, sectionsOf, wayBack } from "@/lib/collection";
import { applyQuery, EMPTY, facetCounts, parseQuery, queryString, shownIn, viewOf, type FacetId, type Query } from "@/lib/filters";
import { SIZE_CHART } from "@/lib/options";
import { wristSpoken, wristText } from "@/lib/wrist";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { buttonClass } from "@/components/ui/button";
import { BagBar } from "./bag-bar";
import { BeadPicture, BeadTray } from "./bead-tray";
import { FilterPanel } from "./filter-panel";
import { ProductCard } from "./product-card";
import { ShopCard, shotOf, SIZES, type CardSize } from "./shop-card";
import { fetchAhead, type Shown } from "./turn-picture";
import { WristDialog } from "./wrist-dialog";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

const DESK = "(min-width: 1024px)";
const calm = "link inline-flex min-h-11 shrink-0 items-center";

/** The collection: bead tray, count line, sorting and filters, and the pieces. The address always holds
 *  the full view, so it can be shared or reloaded; the wrist and the bag live in the visitor's cookies. */
export function ShopView({ products }: { products: Product[] }) {
  const { wrist: saved, cart, setQty } = useShop();
  const params = useSearchParams(), path = usePathname(), search = params.toString();
  const [query, setQuery] = useState(() => parseQuery(new URLSearchParams(search)));
  // Links and the back button change the address from outside. `search` arrives a moment late,
  // so read the address itself and never undo a newer choice.
  useEffect(() => setQuery(parseQuery(new URLSearchParams(window.location.search))), [search]);

  const view = viewOf(query, saved), list = applyQuery(products, query, saved), facets = facetCounts(products, query, saved);
  const { chosen, gift } = query, beads = [...(chosen.metal ?? []), ...(chosen.stone ?? [])] as BeadId[];
  const picked = !!query.q || Object.values(chosen).some((x) => x?.length), plain = !picked && query.sort === "featured";
  const small = isSmall(products), asked = chosen.size?.length === 1 ? chosen.size[0] : undefined;
  const inPanel = (["size", "bead", "price"] as const).reduce((n, f) => n + (chosen[f]?.length ?? 0), 0);

  // --- Changing the view ------------------------------------------------------
  const line = useRef<HTMLDivElement>(null), start = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const back = useRef(false);
  const headerHeight = () => document.querySelector("header")!.offsetHeight;
  const lineTop = () => start.current!.getBoundingClientRect().top + scrollY - headerHeight();
  useEffect(() => {
    const look = () => setStuck(start.current!.getBoundingClientRect().top < headerHeight() - 1);
    look();
    addEventListener("scroll", look, { passive: true });
    addEventListener("resize", look);
    return () => { removeEventListener("scroll", look); removeEventListener("resize", look); };
  }, []);
  const go = (next: Query) => {
    back.current = stuck;
    setQuery(next); // at once, so a press never waits for the address bar
    window.history.replaceState(null, "", path + queryString(next));
  };
  // A shorter list must not leave the visitor below its end: from the stuck line, go back to where the pieces begin.
  useLayoutEffect(() => {
    if (back.current && scrollY > lineTop()) window.scrollTo({ top: lineTop() + 2, behavior: "instant" });
    back.current = false;
  }, [query]);

  const set = (facet: FacetId, ids: string[]) => go({ ...query, chosen: { ...chosen, [facet]: ids } });
  const flip = (facet: FacetId, id: string) => { const cur = chosen[facet] ?? []; return cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]; };
  const toggle = (facet: FacetId, id: string) => set(facet, flip(facet, id));
  const clear = () => go({ ...EMPTY, sort: query.sort, gift });

  // --- Pictures ---------------------------------------------------------------
  const shown = useRef<Shown>(new Map()).current;
  /** The first pieces a bead would bring, fetched while the pointer is still on its way down. */
  const near = (facet: FacetId, id: string) => {
    const next = { ...query, chosen: { ...chosen, [facet]: flip(facet, id) } }, coming = applyQuery(products, next, saved);
    const size = sizeFor(coming);
    for (const p of coming.slice(0, 6)) fetchAhead([shotOf(p, shownIn(p, next.chosen.metal ?? []), size)], SIZES[size]);
  };

  // --- Sort and filter: in the page on a desktop, a sheet on a phone -------------
  const [panel, setPanel] = useState<"" | "fold" | "sheet">("");
  const opener = useRef<HTMLButtonElement>(null);
  const open = () => {
    if (panel) return setPanel("");
    if (!matchMedia(DESK).matches) return setPanel("sheet");
    if (stuck) window.scrollTo({ top: lineTop(), behavior: "instant" });
    setPanel("fold");
  };
  useEffect(() => {
    if (panel !== "fold") return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("[role=dialog]")) return;
      setPanel("");
      opener.current?.focus();
    };
    const wide = matchMedia(DESK), narrow = () => !wide.matches && setPanel("");
    document.addEventListener("keydown", esc);
    wide.addEventListener("change", narrow);
    return () => { document.removeEventListener("keydown", esc); wide.removeEventListener("change", narrow); };
  }, [panel]);
  const panelProps = { query, facets, saved, onSort: (sort: Query["sort"]) => go({ ...query, sort }), onToggle: toggle, onOnly: (f: FacetId, id: string) => set(f, chosen[f]?.includes(id) ? [] : [id]) };

  // --- Bag ----------------------------------------------------------------------
  const [last, setLast] = useState<{ ref: string; undone: boolean } | null>(null);
  const onAdded = (ref: string) => setLast({ ref, undone: false });
  const undo = () => {
    const held = last && cart.find((l) => l.ref === last.ref);
    if (!held) return;
    setQty(held.ref, held.qty - 1);
    setLast({ ref: held.ref, undone: true });
    document.querySelector<HTMLElement>(`[data-add="${held.ref.split("~")[0]}"]`)?.focus({ preventScroll: true });
  };

  // --- Words --------------------------------------------------------------------
  const words = countWords(query), sized = (list.length ? list : products).some((p) => p.options.size);
  const otherSize = !gift && asked && view.wrist !== saved ? SIZE_CHART.find((s) => s.id === asked)!.label : "";
  const mySize = () => { if (asked) set("size", []); };
  const wide = "max-sm:hidden", phone = "sm:hidden";

  const card = (p: Product, size: CardSize, i: number) => (
    <ShopCard key={p.slug} p={p} view={view} asked={gift ? undefined : asked} gift={gift} size={size} eager={i < 3} first={i === 0} shown={shown} onAdded={onAdded} />
  );
  const beside = list.length <= 2 && !plain || small ? goesWith(list) : [];

  return (
    <>
      <noscript><style>{".needs-js { display: none !important }"}</style></noscript>
      {!small && <div className="mt-3 lg:mt-5"><BeadTray groups={facets.filter((f) => f.id === "metal" || f.id === "stone")} chosen={beads} onToggle={toggle} onNear={near} /></div>}

      <div ref={start} aria-hidden />
      <div ref={line} data-count-line data-testid="count-line" className={cn("z-20 -mx-gutter flex h-11 items-center gap-x-3 whitespace-nowrap border-b bg-page px-gutter text-sm sm:gap-x-5 lg:text-base", !small && "sticky top-14 lg:top-16", stuck && !small ? "border-line" : "border-page")}>
        <p data-testid="result-count" role="status" className={cn("truncate", stuck && beads.length ? "shrink-0" : "min-w-0")}>
          {pieces(list.length)}{words && <span className="max-sm:sr-only"> {words}</span>}{!picked && !gift && sized && saved !== null && <span className={wide}>,</span>}
          {gift ? !picked && !stuck && <span className={phone}>, as a gift</span> : !stuck && sized && saved !== null && !otherSize && !picked && <span className={phone}>, your size</span>}
        </p>
        {stuck && !small && beads.length > 0 && (
          <ul aria-label="Chosen beads" className="bare-scroll flex min-w-0 shrink overflow-x-auto max-sm:-mx-2">
            {beads.map((id) => (
              <li key={id}><button aria-label={`Remove ${BEADS[id].name}`} title={BEADS[id].name} onClick={() => { opener.current?.focus({ preventScroll: true }); toggle(chosen.metal?.includes(id) ? "metal" : "stone", id); }} className="flex h-11 w-11 items-center justify-center"><BeadPicture id={id} eager className="[--b:20px]" /></button></li>
            ))}
          </ul>
        )}
        {picked && <button onClick={clear} className={cn(calm, "needs-js", stuck && "max-sm:hidden")}>Clear</button>}
        {gift ? (
          <span className="flex min-w-0 items-center gap-x-3">
            <span className={cn("truncate text-soft", wide)}>A gift: we ask for the size each time</span>
            <button onClick={() => go({ ...query, gift: false })} className={cn(calm, "needs-js", stuck && "max-sm:hidden")}><span className={wide}>Shop for myself</span><span className={phone}>For myself</span></button>
          </span>
        ) : sized && (
          <span className={cn("needs-js flex min-w-0 items-center gap-x-3", !picked && saved !== null && "sm:-ml-3.5", stuck && "max-sm:hidden")}>
            {otherSize ? (
              <><span className="truncate">Showing {otherSize}</span>{saved !== null && <button onClick={mySize} className={calm}>Use my size</button>}</>
            ) : saved !== null ? (
              <><span className={cn("truncate text-soft", wide)}>{picked ? "Priced" : "priced"} for your {wristText(saved)} in wrist</span>
                <WristDialog label={`Change your wrist size, now ${wristSpoken(saved)} in`} className={calm} onSaved={mySize}><span className={cn(!picked && "hidden", phone)}>Your size</span><span className={cn(picked && wide)}>Change</span></WristDialog></>
            ) : asked ? <span className="truncate">Showing {SIZE_CHART.find((s) => s.id === asked)!.label}</span> : (
              <WristDialog className={calm} onSaved={mySize}><span className={cn(!picked && "hidden", phone)}>Set wrist</span><span className={cn(picked && wide)}>Set your wrist</span></WristDialog>
            )}
          </span>
        )}
        {!small && (
          <button ref={opener} onClick={open} aria-expanded={!!panel} aria-controls={panel === "fold" ? "sort-filter" : undefined} className={cn(calm, "needs-js ml-auto")}>
            Sort and filter{inPanel > 0 && ` (${inPanel})`}
          </button>
        )}
      </div>

      {panel === "fold" && (
        <div id="sort-filter" role="region" aria-label="Sort and filter" className="appear -mx-gutter border-b border-line px-gutter pb-8 pt-5"><FilterPanel {...panelProps} /></div>
      )}
      <Sheet open={panel === "sheet"} onOpenChange={(o) => setPanel(o ? "sheet" : "")}>
        <SheetContent side="bottom" className="p-0 sm:p-0" onCloseAutoFocus={(e) => { e.preventDefault(); opener.current?.focus({ preventScroll: true }); }}>
          <SheetTitle className="px-gutter pb-3 pt-6 font-serif text-3xl">Sort and filter</SheetTitle>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-line px-gutter"><FilterPanel {...panelProps} sheet /></div>
          <div className="flex gap-3 border-t border-line px-gutter pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            <button onClick={clear} disabled={!picked} className="link min-h-14 px-2 disabled:text-soft disabled:no-underline">Clear all</button>
            <SheetClose className={buttonClass("primary", "lg", "flex-1")}>{list.length ? `View ${pieces(list.length)}` : "Nothing matches"}</SheetClose>
          </div>
        </SheetContent>
      </Sheet>

      {!list.length ? <Nothing products={products} query={query} saved={saved} onGo={go} onClear={clear} />
        : plain && !small && sectionsOf(list).length > 1 ? (
          <div className="mt-6 grid gap-y-16 lg:grid-cols-6 lg:gap-x-10 lg:gap-y-20">
            {sectionsOf(list).map((s, n) => (
              <section key={s.id} aria-labelledby={`of-${s.id}`} style={{ "--span": s.span, "--across": s.across } as React.CSSProperties} className="lg:[grid-column:span_var(--span)]">
                <h2 id={`of-${s.id}`} className="text-section">{s.label}</h2>
                <div className={cn(GRID, "mt-3", s.list.length === 1 || s.span / s.across === 3 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2", "lg:grid-cols-[repeat(var(--across),minmax(0,1fr))]")}>
                  {s.list.map((p, i) => card(p, s.span / s.across === 3 ? "wide" : s.list.length === 1 ? "solo" : "third", n ? 9 : i))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div data-testid="grid" className={cn(GRID, "mt-3 lg:mt-2", list.length === 1 ? "" : list.length === 2 ? cn("sm:grid-cols-2", !long(list) && "grid-cols-2") : "grid-cols-2 lg:grid-cols-3")}>
            {list.map((p, i) => card(p, sizeFor(list), i))}
          </div>
        )}

      {beside.length > 0 && (
        <section aria-labelledby="goes-with" className="pt-20 lg:pt-28">
          <h2 id="goes-with" className="text-section">{list.length > 1 ? "Goes with these" : "Goes with it"}</h2>
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3 lg:gap-x-10">
            {beside.map((p, i) => <div key={p.slug} className={cn(i === 2 && "max-lg:hidden")}><ProductCard p={p} related giftWrist={gift ? null : undefined} finish={shownIn(p, view.metals).finish} onAdded={onAdded} /></div>)}
          </div>
        </section>
      )}
      {last && <BagBar last={last} onUndo={undo} />}
    </>
  );
}

const GRID = "grid gap-x-4 gap-y-10 lg:gap-x-10 lg:gap-y-16";
/** Long pieces need the width: on a phone they get all of it. */
const long = (list: Product[]) => list.every((p) => CATEGORIES[p.category].span > 2);
const sizeFor = (list: Product[]): CardSize => (list.length === 1 ? "lead" : list.length === 2 ? (long(list) ? "wide" : "half") : "third");

/** No dead end: it says what was asked for and offers the one thing to let go of. */
function Nothing({ products, query, saved, onGo, onClear }: { products: Product[]; query: Query; saved: number | null; onGo: (q: Query) => void; onClear: () => void }) {
  const way = wayBack(products, query, saved);
  return (
    <div className="py-16 lg:py-24">
      <p className="max-w-[26ch] text-balance font-serif text-name-lg">{nothingWords(query)}</p>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
        {way && <button onClick={() => onGo(way.next)} className={buttonClass("primary", "lg", "whitespace-normal")}>{way.words}</button>}
        <button onClick={onClear} className={way ? cn(calm) : buttonClass("primary", "lg")}>Clear everything</button>
      </div>
    </div>
  );
}
