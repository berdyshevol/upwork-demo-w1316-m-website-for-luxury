import { Fragment } from "react";
import type { Metadata } from "next";
import { CARE_GUIDE } from "@/lib/care";
import { Page, Prose } from "@/components/page";

export const metadata: Metadata = { title: "Materials and care" };

export default function CarePage() {
  return (
    <Page title="Materials and care" intro="What each piece is made of, and how to keep it looking the way it arrived." narrow>
      <Prose>
        {CARE_GUIDE.map((c) => <Fragment key={c.title}><h2>{c.title}</h2><p>{c.text}</p></Fragment>)}
      </Prose>
    </Page>
  );
}
