"use client";
import Link from "next/link";
import { useId } from "react";
import { sizeOfWrist, wristSpoken, wristText, WRIST } from "@/lib/wrist";

/** The one wrist control of the site. The stage and this slider always show the same number. */
export function WristSlider({ value, onChange, label, size }: { value: number; onChange: (eighths: number) => void; label: string; /** Size said aloud, when it is not simply the wrist's own. */ size?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between text-sm text-soft"><span>{label}</span><span className="hidden sm:inline">Slide, or drag the picture</span></label>
      <input
        id={id} data-testid="wrist" type="range" className="wrist" min={WRIST.min} max={WRIST.max} step={1} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={`${wristSpoken(value)} inches, size ${size ?? sizeOfWrist(value).label}`}
      />
      <div className="-mt-1 flex justify-between px-[13px] text-sm text-soft" aria-hidden>{[40, 44, 48, 52, 56].map((e) => <span key={e} className="flex w-0 justify-center">{wristText(e)}</span>)}</div>
    </div>
  );
}

/** Said beside every live picture. In still mode the picture no longer follows the slider, so that is said too. */
export function DrawnNote({ still, showing = "a 6 in wrist", className }: { still?: boolean; showing?: string; className?: string }) {
  return (
    <p className={className ?? "text-sm text-soft"} data-testid="drawn-note">
      Drawn to scale by us, not photographed. Use the fit as a guide.{still && ` The picture shows ${showing}.`}
    </p>
  );
}

export function OutsideRange() {
  return <p className="text-sm text-soft">Under 5 or over 7 in? <Link href="/contact" className="link text-ink">Ask us about your size</Link></p>;
}
