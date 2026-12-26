import { cn } from "@/lib/utils";

/** The shared frame of inner pages: a title, an optional intro, then content. */
export function Page({ title, intro, narrow, children }: { title: React.ReactNode; intro?: React.ReactNode; narrow?: boolean; children?: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-shop px-gutter pb-8 pt-8 lg:pt-14">
      <h1 className="max-w-[14ch] lg:text-[4.5rem]">{title}</h1>
      <div className={cn(narrow && "max-w-3xl")}>
        {intro && <p className="mt-4 max-w-[60ch] text-pretty text-lg text-soft">{intro}</p>}
        {children}
      </div>
    </section>
  );
}

/** Readable long text for help pages. */
export function Prose({ children }: { children: React.ReactNode }) {
  return <div className="mt-8 max-w-prose space-y-3 [&_a]:underline [&_a]:decoration-edge [&_a]:underline-offset-4 [&_h2]:pt-7 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1">{children}</div>;
}
