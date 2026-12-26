import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { Page } from "@/components/page";

export default function NotFound() {
  return (
    <Page title="This piece isn't in the collection" intro="The link may be mistyped, or the piece may have been retired." narrow>
      <Link href="/shop" className={buttonClass("primary", "lg", "mt-8")}>Browse the collection</Link>
    </Page>
  );
}
