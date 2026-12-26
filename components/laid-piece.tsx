import type { Product, Selection } from "@/lib/catalog";
import { PIECE, pieceMargin, pieceSrcSet } from "@/lib/renders";
import { cn } from "@/lib/utils";
import { ProductPicture } from "./picture";

/** Where a piece lies: how wide the strand is, how tall a picture of anything else, and what the browser may fetch. */
const PLACES = {
  page: { strand: "w-[62%] max-w-[19rem] lg:w-full", other: "h-[104px] lg:h-[132px]", sizes: "(min-width: 1280px) 304px, (min-width: 1024px) 192px, (min-width: 540px) 304px, 56vw" },
  drawer: { strand: "w-[240px] [@media(max-height:699px)]:w-[200px]", other: "h-[88px]", sizes: "240px" },
  list: { strand: "w-32", other: "h-[72px]", sizes: "128px" },
} as const;
/** Two or three strands lie a little out of line, as they do when a hand puts them down. */
const SHIFT = [0, 1.6, 0.5];

/** A piece of the order, laid on the bench: one strand for each bracelet, at one scale for all of them.
 *  Pieces with a letter, and everything that is not a bracelet, show their own picture. */
export function LaidPiece({ product: p, sel, qty = 1, most = 3, place, eager }: { product: Product; sel: Selection; qty?: number; most?: number; place: keyof typeof PLACES; eager?: boolean }) {
  const { strand, other, sizes } = PLACES[place];
  if (p.category !== "bracelets" || p.options.initial)
    return <div className={other}><ProductPicture product={p} sel={sel} decorative eager={eager} sizes={place === "page" ? "160px" : "106px"} className="h-full w-auto -translate-x-[11%]" /></div>;
  const srcSet = pieceSrcSet(p, sel);
  return (
    <div data-testid="strands" className={strand} style={{ transform: `translateX(${-100 * pieceMargin(p)}%)` }}>
      {Array.from({ length: Math.min(qty, most) }, (_, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i} src={srcSet.split(" ")[0]} srcSet={srcSet} sizes={sizes} width={PIECE.w} height={PIECE.h} alt="" loading={eager ? undefined : "lazy"} decoding="async"
          className={cn("strand piece-fade relative block h-auto w-full", i > 0 && "-mt-[9%]")} style={{ left: `${SHIFT[i]}%` }}
        />
      ))}
    </div>
  );
}
