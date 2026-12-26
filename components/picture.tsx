import { bigSetSrcSet, cardSrcSet, lineSrcSet, pictureId, setSrcSet } from "@/lib/renders";
import { itemsOf, type Bundle } from "@/lib/bundles";
import type { Product, Selection } from "@/lib/catalog";
import { cn } from "@/lib/utils";

type Shared = { sizes?: string; className?: string; decorative?: boolean; eager?: boolean };
// Phones get a picture of twice the drawn size at most; three times is not visible and costs data.
const GRID = "(min-width: 1024px) 23vw, (min-width: 640px) 46vw, 30vw";

function Still({ srcSet, alt, sizes, className, eager }: { srcSet: string; alt: string } & Shared) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={srcSet.split(" ")[0]} srcSet={srcSet} sizes={sizes ?? GRID} alt={alt} width={960} height={960} loading={eager ? undefined : "lazy"} decoding="async" className={cn("aspect-[6/5] w-full object-cover", className)} />;
}

/** A product as our own renderer draws it: the piece alone, on whatever the page colour is. */
export function ProductPicture({ product: p, sel = {}, decorative, ...rest }: { product: Product; sel?: Selection } & Shared) {
  return <Still srcSet={cardSrcSet(p, sel)} alt={decorative ? "" : p.name} {...rest} />;
}

/** A strand laid out straight, edge to edge of the screen. Phones get a picture of their own, closer up. */
export function StrandPicture({ product: p, sel = {} }: { product: Product; sel?: Selection }) {
  const id = pictureId(p, sel);
  return (
    <picture>
      <source media="(min-width: 1024px)" srcSet={lineSrcSet(id, "desk")} sizes="100vw" width={2880} height={320} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img srcSet={lineSrcSet(id, "phone")} sizes="66vw" alt="" width={1170} height={240} loading="lazy" decoding="async" className="block h-auto w-full" />
    </picture>
  );
}

/** The large picture of a ready-made stack. Only wide screens are offered the 1600 px file. */
export function BigSetPicture({ bundle: b, className }: { bundle: Bundle; className?: string }) {
  return (
    <picture>
      <source media="(min-width: 1024px)" srcSet={bigSetSrcSet(b.slug)} sizes="(min-width: 1600px) 850px, 55vw" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img srcSet={setSrcSet(b.slug)} sizes="60vw" alt={`${b.name}, the bracelets one on top of another`} width={960} height={960} loading="lazy" decoding="async" className={cn("h-full w-full object-cover", className)} />
    </picture>
  );
}

/** A ready-made set: a stack is piled as it would be worn, the pieces of a gift set may lie side by side. */
export function SetPicture({ bundle: b, decorative, ...rest }: { bundle: Bundle } & Shared) {
  const what = b.kind === "stack" ? "the bracelets one on top of another" : itemsOf(b.pieces).map((i) => i.product.name).join(" and ");
  return <Still srcSet={setSrcSet(b.slug)} alt={decorative ? "" : `${b.name}, ${what}`} {...rest} />;
}
