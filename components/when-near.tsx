"use client";
import { useEffect, useRef, useState } from "react";

/** Holds back pictures far below the first screen. Browsers fetch lazy pictures from more than a
 *  thousand pixels away, which on a phone is most of a page nobody has scrolled yet. */
export function WhenNear({ children, className, margin = "600px" }: { children: React.ReactNode; className: string; margin?: string }) {
  const [near, setNear] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: margin });
    io.observe(box.current!);
    return () => io.disconnect();
  }, [margin]);
  return <div ref={box} className={className}>{near ? children : <noscript>{children}</noscript>}</div>;
}
