import Link from "next/link";
import { Page } from "@/components/page";

export default function NotFound() {
  return (
    <Page title="This piece isn't in the collection" intro="The link may be mistyped, or the piece may have been retired." narrow>
      <Link href="/shop" className="mt-8 inline-flex h-14 items-center bg-espresso px-9 text-ivory">Browse the collection</Link>
    </Page>
  );
}
