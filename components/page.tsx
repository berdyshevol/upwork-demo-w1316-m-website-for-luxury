import { cn } from "@/lib/utils";

/** The shared frame of inner pages: a heading, an optional intro, then content. */
export function Page({ title, intro, narrow, children }: { title: string; intro?: React.ReactNode; narrow?: boolean; children?: React.ReactNode }) {
  return (
    <section className={cn("mx-auto px-5 py-8 sm:px-8 sm:py-12", narrow ? "max-w-3xl" : "max-w-7xl")}>
      <h1 className="text-4xl sm:text-6xl">{title}</h1>
      {intro && <p className="mt-3 max-w-2xl leading-relaxed text-taupe">{intro}</p>}
      {children}
    </section>
  );
}

/** Readable long text for help pages. */
export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-10 space-y-4 leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_h2]:pt-6 [&_h2]:text-3xl [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1">{children}</div>
  );
}
