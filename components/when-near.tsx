"use client";
import { useEffect, useRef, useState } from "react";

/** Holds back pictures far below the first screen. Browsers fetch lazy pictures from more than a
 *  thousand pixels away, which on a phone is most of a page nobody has scrolled yet. */
export function WhenNear({ children, className }: { children: React.ReactNode; className: string }) {
  const [near, setNear] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "600px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  return <div ref={box} className={className}>{near ? children : <noscript>{children}</noscript>}</div>;
}
