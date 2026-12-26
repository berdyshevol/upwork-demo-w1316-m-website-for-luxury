import type { Metadata } from "next";
import { OPTIONS } from "@/lib/options";
import { Page } from "@/components/page";
import { SizeFinder, SizeTable } from "@/components/size-guide";

export const metadata: Metadata = { title: "Size guide" };

export default function SizeGuidePage() {
  return (
    <Page title="Size guide" intro="Wrap a tape, or a strip of paper, around your wrist just below the bone. Keep it snug, not tight, and read off the length." narrow>
      <div className="mt-10"><SizeFinder /></div>
      <h2 className="mt-14 text-3xl">Bracelets</h2>
      <div className="mt-4"><SizeTable /></div>
      <p className="mt-4 text-taupe">Beads of 5 and 6mm take up more room inside the circle. If you are between two sizes, choose the larger one for those.</p>
      <h2 className="mt-14 text-3xl">Necklaces</h2>
      <ul className="mt-4 divide-y divide-sand border-y border-sand">
        {OPTIONS.length.values.map((v) => <li key={v.id} className="flex justify-between py-3"><span>{v.label}</span><span className="text-taupe">{v.hint}</span></li>)}
      </ul>
      <h2 className="mt-14 text-3xl">Rings</h2>
      <p className="mt-4 text-taupe">US sizes 5 to 9. The beads sit on a stretch cord, so between sizes choose the smaller one.</p>
    </Page>
  );
}
