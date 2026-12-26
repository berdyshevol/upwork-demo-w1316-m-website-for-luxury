"use client";
import { useEffect, useRef } from "react";
import { BEADS, type BeadId } from "@/lib/beads";
import type { FacetId } from "@/lib/filters";
import { beadSrc } from "@/lib/renders";
import { cn } from "@/lib/utils";

/** One bead, drawn by the shop's own renderer. The class sets its width, as in "[--b:46px]". */
export function BeadPicture({ id, eager, className }: { id: BeadId; eager?: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn("bead", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={beadSrc(id)} alt="" width={192} height={192} loading={eager ? undefined : "lazy"} decoding="async" />
    </span>
  );
}

export interface TrayGroup { id: FacetId; label: string; values: { id: string; label: string; count: number }[] }

/** The jeweller's tray: pick beads and the collection restrings itself. Real checkboxes in two groups. */
export function BeadTray({ groups, chosen, onToggle, onNear }: { groups: TrayGroup[]; chosen: string[]; onToggle: (facet: FacetId, id: string) => void; /** The pointer or the focus has reached a bead. */ onNear: (facet: FacetId, id: string) => void }) {
  const row = useRef<HTMLDivElement>(null);
  // On a phone the row runs off the edge. A bead chosen by a link is brought into it; the page itself stays put.
  useEffect(() => {
    const el = row.current!, on = el.querySelector<HTMLElement>("input:checked")?.parentElement;
    if (on && on.offsetLeft + on.offsetWidth > el.clientWidth) el.scrollLeft = on.offsetLeft - el.clientWidth / 2 + on.offsetWidth / 2;
  }, []);
  let n = 0;
  return (
    <div ref={row} data-testid="bead-tray" className="bare-scroll needs-js relative -mx-gutter flex snap-x snap-proximity scroll-px-gutter gap-[var(--gap)] overflow-x-auto overscroll-x-contain px-gutter py-2 [--b:42px] [--gap:1rem] lg:[--b:46px] lg:[--gap:clamp(0.75rem,calc((min(100vw,100rem)_-_10vw_-_48.5rem)/13),3.25rem)]">
      {groups.map((g, i) => (
        <fieldset key={g.id} className={cn("flex shrink-0 gap-[var(--gap)]", i > 0 && "border-l border-line pl-[var(--gap)]")}>
          <legend className="sr-only">{g.label}</legend>
          {g.values.map((v) => {
            const id = v.id as BeadId, on = chosen.includes(id), off = !v.count && !on, { name, label } = BEADS[id];
            return (
              <label
                key={id} onPointerEnter={() => onNear(g.id, id)} onPointerDown={() => onNear(g.id, id)}
                className={cn("relative flex min-w-[max(2.75rem,var(--b))] snap-start flex-col items-center gap-1.5 whitespace-nowrap text-sm focus-inside", off ? "cursor-not-allowed" : "cursor-pointer")}
              >
                <input type="checkbox" checked={on} disabled={off} onChange={() => onToggle(g.id, id)} onFocus={() => onNear(g.id, id)} aria-label={name.toLowerCase() === label ? name : `${name}, ${label}`} className="sr-only" />
                <span className={cn("rounded-full transition-opacity duration-state", on && "ring-1 ring-ink ring-offset-[3px] ring-offset-page", off && "opacity-35")}><BeadPicture id={id} eager={n++ < 6} /></span>
                <span className={cn("underline decoration-1 underline-offset-4 transition-colors duration-fast", on ? "text-ink decoration-ink" : "text-soft decoration-transparent")}>{name}</span>
              </label>
            );
          })}
        </fieldset>
      ))}
    </div>
  );
}
