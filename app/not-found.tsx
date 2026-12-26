import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-5 py-28 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-4 text-5xl">This piece isn&apos;t in the collection</h1>
      <p className="mt-6 text-taupe">It may have sold out of the season, or the link was mistyped.</p>
      <Link href="/shop" className="mt-10 inline-flex h-12 items-center bg-espresso px-8 text-xs uppercase tracking-[0.2em] text-ivory">
        Browse the collection
      </Link>
    </section>
  );
}
