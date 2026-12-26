import type { Metadata } from "next";
import { Page } from "@/components/page";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return <Page title="Contact" intro="A question about a size, a gift or an order. In this demo the form shows how it works but sends nothing." narrow><ContactForm /></Page>;
}
