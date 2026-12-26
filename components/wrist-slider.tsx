"use client";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { sizeOfWrist, wristSpoken, wristText, WRIST } from "@/lib/wrist";
import { choiceClass } from "./option-picker";
import { cn } from "@/lib/utils";

/** A size name under the scale. `out` is sold out; `made` is false when the design does not come in it. */
export interface SizeName { id: string; label: string; on: boolean; out: boolean; made: boolean }

/** The one wrist control of the site. The stage and this slider always show the same number. */
export function WristSlider({ value, onChange, label, quiet, size, plain, sizes, onSize, aside }: { /** Replaces the inches under the scale: each name stands under its own half inch and moves the slider there. */ sizes?: SizeName[]; onSize?: (id: string) => void; /** Stands at the end of the label's line. */ aside?: React.ReactNode; value: number; onChange: (eighths: number) => void; label: string; /** On phones the label is kept for screen readers only. */ quiet?: boolean; /** Size said aloud, when it is not simply the wrist's own. */ size?: string; /** No picture beside it to drag. */ plain?: boolean }) {
  const id = useId(), input = useRef<HTMLInputElement>(null);
  // Someone may have moved it before the page was ready to listen.
  useEffect(() => {
    const early = Number(input.current!.value);
    if (early !== value) onChange(early);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div>
      {aside
        ? <div className="-mb-1 flex items-center justify-between text-sm text-soft"><label htmlFor={id}>{label}</label>{aside}</div>
        : <label htmlFor={id} className={cn("flex items-baseline justify-between text-sm text-soft", quiet && "max-sm:sr-only")}><span>{label}</span>{!plain && <span className="hidden sm:inline">Slide, or drag the picture</span>}</label>}
      <input
        ref={input} id={id} data-testid="wrist" type="range" autoComplete="off" className="wrist" min={WRIST.min} max={WRIST.max} step={1} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={`${wristSpoken(value)} inches, size ${size ?? sizeOfWrist(value).label}`}
      />
      {sizes ? (
        <div className="relative px-[13px]">
          <div aria-hidden className="pointer-events-none absolute inset-x-[13px] -top-[22px] flex justify-between">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-2 w-px bg-ink" />)}</div>
          <div className="-mt-2.5 grid grid-cols-4">
            {sizes.map((s) => (
              <button key={s.id} type="button" aria-pressed={s.on} disabled={!s.made} onClick={() => onSize?.(s.id)} className="group -mx-1 flex min-h-11 items-center justify-center whitespace-nowrap disabled:cursor-not-allowed max-[389px]:text-sm max-[339px]:tracking-[-0.03em]">
                <span className={choiceClass(s.on, s.out, !s.made)}>{s.label}{!s.made && <span className="sr-only">, not made in this design</span>}{s.out && <span className="sr-only">, sold out</span>}</span>
              </button>
            ))}
          </div>
        </div>
      ) : <div className="-mt-1 flex justify-between px-[13px] text-sm text-soft" aria-hidden>{[40, 44, 48, 52, 56].map((e) => <span key={e} className="flex w-0 justify-center">{wristText(e)}</span>)}</div>}
    </div>
  );
}

/** Said beside every live picture. In still mode the picture no longer follows the slider, so that is said too. */
export function DrawnNote({ still, showing = "a 6 in wrist" }: { still?: boolean; showing?: string }) {
  return (
    <p className="text-sm text-soft" data-testid="drawn-note">
      Drawn to scale by us, not photographed. Use the fit as a guide.{still && ` The picture shows ${showing}.`}
    </p>
  );
}

export function OutsideRange({ piece }: { /** The piece it is about: it goes along to the contact page. */ piece?: string }) {
  return <p className="text-sm text-soft">Under 5 or over 7 in? <Link href={`/contact?about=size${piece ? `&piece=${piece}` : ""}`} className="link text-ink">Ask us about your size</Link></p>;
}
