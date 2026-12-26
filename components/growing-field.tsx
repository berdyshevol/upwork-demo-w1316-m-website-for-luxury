"use client";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** A text field that is as tall as its words, in every browser: an invisible copy of them gives it its height.
 *  Words typed before the page was ready to listen are kept. */
export function GrowingField({ value, onChange, text, className, ...rest }: Omit<React.ComponentProps<"textarea">, "value" | "onChange" | "className"> & {
  value: string; onChange: (value: string) => void; /** Type, padding and the greatest height, for the field and for the copy. */ text: string; className?: string;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const early = field.current!.value;
    if (early !== value) onChange(early);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page starts to listen
  }, []);
  const shared = cn("col-start-1 row-start-1 whitespace-pre-wrap [overflow-wrap:anywhere]", text);
  return (
    <div className={cn("grid grid-cols-1", className)}>
      <div aria-hidden className={cn(shared, "invisible overflow-hidden")}>{`${value} `}</div>
      <textarea ref={field} value={value} onChange={(e) => onChange(e.target.value)} className={cn(shared, "block h-full min-h-0 w-full resize-none bg-transparent outline-none placeholder:text-soft")} {...rest} />
    </div>
  );
}
