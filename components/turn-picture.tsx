"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface Shot { id: string; srcSet: string; /** A crop of its own for phones. */ phone?: string }
/** The last picture each card really had on screen, kept by the page. A card that moves to another
 *  part of the page starts from it, so the metal turns there too. */
export type Shown = Map<string, Shot>;

const TURN = 180, STEP = 30, MOST = 9;
const onScreen = (el: Element) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; };

/** A product picture whose metal can turn. The old picture stays until the new one is decoded, then one
 *  fades into the other. When a whole row turns, the cards follow one another in reading order. */
export function TurnPicture({ shot, sizes, slug, shown, together = false, eager, first, className, alt = "", shape = "aspect-[4/3] object-cover" }: {
  shot: Shot; sizes: string; slug: string; shown?: Shown; /** One of many changing at once. */ together?: boolean; alt?: string; /** Aspect and fit, when it is not a card. */ shape?: string; eager?: boolean; /** The largest picture of the page. */ first?: boolean; className?: string;
}) {
  const [layers, setLayers] = useState<Shot[]>(() => { const was = shown?.get(slug); return was && was.id !== shot.id ? [was] : [shot]; });
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLayers((l) => (l.at(-1)!.id === shot.id ? l : onScreen(box.current!) ? [...l.filter((x) => x.id !== shot.id), shot] : [shot]));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the id stands for the picture
  }, [shot.id]);

  const top = layers.at(-1)!.id;
  useEffect(() => {
    if (layers.length < 2) {
      if (box.current!.querySelector("img")!.complete) shown?.set(slug, layers[0]); // loaded before the page was listening
      return;
    }
    let live = true;
    const el = box.current!, imgs = [...el.querySelectorAll("img")], next = imgs.at(-1)!, start = performance.now();
    const place = together ? Math.min(MOST, [...document.querySelectorAll("[data-turn]")].filter(onScreen).indexOf(el)) : 0;
    void (async () => {
      await next.decode().catch(() => {});
      if (!live) return;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const how = { duration: TURN, delay: Math.max(0, start + place * STEP - performance.now()), easing: "linear", fill: "both" as const };
        imgs.slice(0, -1).forEach((i) => i.animate([{ opacity: 1 }, { opacity: 0 }], how));
        await next.animate([{ opacity: 0 }, { opacity: 1 }], how).finished.catch(() => {});
      }
      if (live) setLayers((l) => l.slice(-1));
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new top layer starts a new turn
  }, [top, layers.length]);

  return (
    <div ref={box} data-turn={slug} className={cn("relative isolate", className)}>
      {layers.map((s, i) => (
        <picture key={s.id} className="contents">
        {s.phone && <source media="(max-width: 639px)" srcSet={s.phone} sizes={sizes} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          srcSet={s.srcSet} src={s.srcSet.split(" ")[0]} sizes={sizes} alt={i === layers.length - 1 ? alt : ""} width={960} height={720} decoding={i ? "async" : "sync"}
          loading={eager || i ? undefined : "lazy"} fetchPriority={first ? "high" : undefined}
          onLoad={() => shown?.set(slug, s)}
          // Added together, the two halves of the fade make one whole picture: no dip, and no darker shadow.
          style={layers.length > 1 ? { mixBlendMode: "plus-lighter", opacity: i === layers.length - 1 ? 0 : undefined } : undefined}
          className={cn("w-full", shape, i > 0 && "absolute inset-0")}
        />
        </picture>
      ))}
    </div>
  );
}

/** Fetches pictures before they are asked for, when a pointer or the focus reaches a metal. */
const ahead = new Map<string, HTMLImageElement>();
export function fetchAhead(shots: Shot[], sizes: string) {
  for (const s of shots) {
    if (ahead.has(s.id)) continue;
    const img = new Image();
    img.sizes = sizes;
    img.srcset = s.srcSet;
    ahead.set(s.id, img);
  }
}
