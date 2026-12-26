"use client";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { stageSrcSet, type StagePicture } from "@/lib/renders";
import type { StrandSpec } from "@/lib/strand";
import type { Live } from "./live";
import { cn } from "@/lib/utils";

/** "poster" until the live picture is proven smooth; "still" when this browser should keep the picture. */
export type StageMode = "poster" | "live" | "still";
export interface StageHandle { stretch(key?: string): void; /** The strands slide off the narrow end; resolves when they are gone. */ leave(): Promise<void> }

const SLOW = "eleve-still";
const remember = () => { try { sessionStorage.setItem(SLOW, "1"); } catch {} };
const remembered = () => { try { return sessionStorage.getItem(SLOW) === "1"; } catch { return false; } };

/**
 * The jeweller's mandrel. The server sends the poster, which is the whole picture on its own;
 * the live version is fetched when the browser is idle and takes over in exactly the same state.
 */
export function Stage({ picture, calmPicture, start = 48, alt, strands, wrist, near = false, hold = false, opening = false, fromBare = false, eager = true, onWrist, onTap, onMode, handle, className, children }: {
  picture: StagePicture;
  /** Shown instead for reduced motion and in still mode, when the poster is the start of a move. */
  calmPicture?: StagePicture;
  /** The wrist in the poster, in eighths of an inch. */
  start?: number;
  alt: string;
  strands: StrandSpec[];
  wrist: number;
  near?: boolean;
  /** Keeps the light where it is while the page scrolls under the picture. */
  hold?: boolean;
  opening?: boolean;
  /** The poster shows the bare mandrel: the strands are strung on once the live picture is up. */
  fromBare?: boolean;
  eager?: boolean;
  onWrist: (eighths: number) => void;
  onTap?: (key: string) => void;
  onMode?: (mode: StageMode) => void;
  handle?: Ref<StageHandle>;
  className?: string;
  children?: React.ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), live = useRef<Live | null>(null);
  const [mode, setMode] = useState<StageMode>("poster");
  const [first] = useState(picture); // the poster stays put under the live picture instead of loading more files
  const latest = useRef({ strands, wrist, near, hold, onWrist, onTap, onMode });
  useEffect(() => {
    latest.current = { strands, wrist, near, hold, onWrist, onTap, onMode };
    live.current?.set({ strands, wrist, near, hold });
  });
  useEffect(() => latest.current.onMode?.(mode), [mode]);
  useImperativeHandle(handle, () => ({ stretch: (key) => live.current?.stretch(key), leave: () => live.current?.leave() ?? Promise.resolve() }), []);

  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (remembered() || !window.WebGL2RenderingContext) { setMode("still"); return; }
    let off = false;
    const start_ = async () => {
      if (off) return;
      const give = (slow: boolean) => { if (off) return; if (slow) remember(); live.current = null; setMode("still"); };
      try {
        const { mount } = await import("./live");
        if (off) return;
        const { strands, wrist, near, hold } = latest.current;
        const made = await mount(canvas.current!, { strands: fromBare ? [] : strands, wrist, near, hold }, { start: calm && calmPicture ? 48 : start, opening, calm, enter: fromBare ? "string" : "slide" }, {
          ready: () => !off && setMode("live"),
          fail: () => give(true),
          wrist: (w) => latest.current.onWrist(w),
          tap: (key) => latest.current.onTap?.(key),
        });
        if (off) return made?.stop();
        if (!made) return give(true);
        live.current = made;
        const now = latest.current;
        made.set({ strands: now.strands, wrist: now.wrist, near: now.near, hold: now.hold });
      } catch {
        give(false); // no connection, or an old browser: the poster already says it all
      }
    };
    // Near the screen, after the page has loaded, and in an idle moment.
    const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(() => void start_(), { timeout: 1500 }) : setTimeout(start_, 200));
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (document.readyState === "complete") idle();
      else window.addEventListener("load", idle, { once: true });
    }, { rootMargin: "300px" });
    io.observe(host.current!);
    return () => { off = true; io.disconnect(); live.current?.stop(); live.current = null; };
    // One canvas for the life of the page; every change arrives through set().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shown = mode === "still" ? (calmPicture ?? picture) : first;
  return (
    <div ref={host} data-testid="stage" data-mode={mode} className={cn("stage relative h-[380px] select-none sm:h-[max(380px,min(72vw,62svh))] overflow-hidden font-serif lg:h-[max(460px,min(43vw,calc(100svh-180px)))]", mode === "live" && "cursor-grab active:cursor-grabbing", className)}>
      <picture className={cn("transition-opacity duration-200 motion-reduce:transition-none", mode === "live" && "opacity-0")}>
        {calmPicture && mode === "poster" && <source media="(prefers-reduced-motion: reduce) and (min-width: 1024px)" srcSet={stageSrcSet(calmPicture, "desk")} sizes="100vw" />}
        {calmPicture && mode === "poster" && <source media="(prefers-reduced-motion: reduce)" srcSet={stageSrcSet(calmPicture, "phone")} sizes="100vw" />}
        <source media="(min-width: 1024px)" srcSet={stageSrcSet(shown, "desk")} sizes="100vw" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt={alt} srcSet={stageSrcSet(shown, "phone")} sizes="100vw" fetchPriority={eager ? "high" : "auto"} decoding="sync" draggable={false} className={cn("pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-300 lg:object-[62%_50%]", mode === "still" && near && "origin-[56%_34%] scale-[2.1] lg:origin-[64%_40%]")} />
      </picture>
      <canvas ref={canvas} aria-hidden className={cn("absolute inset-0 h-full w-full", mode !== "live" && "invisible")} />
      {children}
    </div>
  );
}
