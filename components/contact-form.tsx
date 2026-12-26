"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const TOPICS = ["Sizing", "A gift", "An order", "Something else"];

export function ContactForm() {
  const [done, setDone] = useState(false);
  if (done)
    return (
      <div role="status" className="mt-8 bg-linen p-8">
        <p className="font-serif text-2xl">Thank you. Nothing was sent.</p>
        <p className="mt-2 text-taupe">In the live shop this message would reach the owner&apos;s inbox. The demo does not send or keep it.</p>
        <button onClick={() => setDone(false)} className="mt-4 min-h-11 underline underline-offset-4">Write another</button>
      </div>
    );
  return (
    <form className="mt-8 space-y-6" onSubmit={(e) => { e.preventDefault(); setDone(true); }}>
      <div>
        <label htmlFor="topic">What is it about?</label>
        <select id="topic" className="mt-2 h-12 w-full border border-espresso/30 bg-transparent px-3">{TOPICS.map((t) => <option key={t}>{t}</option>)}</select>
      </div>
      <div>
        <label htmlFor="message">Your message</label>
        <textarea id="message" required rows={6} maxLength={1000} className="mt-2 w-full border border-espresso/30 bg-transparent p-3" />
      </div>
      <Button type="submit" size="lg">Try the form</Button>
    </form>
  );
}
