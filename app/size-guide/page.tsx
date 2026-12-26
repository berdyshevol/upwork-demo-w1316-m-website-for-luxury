import type { Metadata } from "next";
import { OPTIONS } from "@/lib/options";
import { stageSrcSet } from "@/lib/renders";
import { Page } from "@/components/page";
import { SizeFinder, SizeTable } from "@/components/size-guide";

export const metadata: Metadata = { title: "Size guide" };

export default function SizeGuidePage() {
  return (
    <Page title="Size guide" intro="Wrap a tape, or a strip of paper, around your wrist just below the bone. Keep it snug, not tight, and read off the length.">
      <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:order-2 lg:col-span-5"><SizeFinder /></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img srcSet={stageSrcSet({ id: "aurelia-yellow" }, "phone")} sizes="(min-width: 1024px) 50vw, 90vw" width={1170} height={1140} alt="The Aurelia bracelet on a sizing mandrel, at 6 inches" className="aspect-[1.1] w-full object-cover lg:col-span-7" />
      </div>
      <div className="mt-14 grid gap-x-12 gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2>Bracelets</h2>
          <div className="mt-3"><SizeTable /></div>
          <p className="mt-4 max-w-prose text-soft">Beads of 5 and 6mm take up more room inside the circle. If you are between two sizes, choose the larger one for those.</p>
        </div>
        <div className="lg:col-span-5">
          <h2>Necklaces</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {OPTIONS.length.values.map((v) => <li key={v.id} className="flex justify-between py-3"><span>{v.label}</span><span className="text-soft">{v.hint}</span></li>)}
          </ul>
          <h2 className="mt-10">Rings</h2>
          <p className="mt-3 text-soft">US sizes 5 to 9. The beads sit on a stretch cord, so between sizes choose the smaller one.</p>
        </div>
      </div>
    </Page>
  );
}
