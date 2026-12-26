"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES, CATEGORY_IDS, getProduct, PRODUCTS } from "@/lib/catalog";
import { looksLikeEmail, TOPICS, type TopicId } from "@/lib/contact";
import { wristSpoken, wristText } from "@/lib/wrist";
import { Button } from "@/components/ui/button";
import { GrowingField } from "./growing-field";
import { LaidPiece } from "./laid-piece";
import { choiceClass } from "./option-picker";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

const line = "mt-1 block h-11 w-full rounded-none border-b border-edge bg-transparent text-ink aria-[invalid=true]:border-error";
const serif = "font-serif text-[1.375rem] leading-[1.45] lg:text-[1.625rem]";

/** One white sheet: the letter as it is written, and then as the owner would receive it. This is a demo, so
 *  nothing is sent, and nothing that is typed goes into a cookie or into the address. */
export function ContactForm({ about, piece: asked }: { about: TopicId | null; piece: string | null }) {
  const { wrist } = useShop();
  const [topic, setTopic] = useState(about), [piece, setPiece] = useState(asked);
  const [words, setWords] = useState(""), [name, setName] = useState(""), [email, setEmail] = useState("");
  const [many, setMany] = useState(""), [date, setDate] = useState("");
  const [wrong, setWrong] = useState<"" | "words" | "email">(""), [shown, setShown] = useState(false);
  // Until the page listens the button does nothing, so a letter can never go anywhere by accident.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const form = useRef<HTMLFormElement>(null), said = useRef<HTMLParagraphElement>(null), wasShown = useRef(false);
  const t = TOPICS.find((x) => x.id === topic), p = piece ? getProduct(piece) : undefined, several = topic === "several";
  const mine = wrist === null ? "" : `My wrist is ${wristText(wrist)} in.`;

  useEffect(() => {
    if (shown) said.current!.focus();
    else if (wasShown.current) form.current!.querySelector("textarea")!.focus();
    wasShown.current = shown;
  }, [shown]);

  const see = (e: React.FormEvent) => {
    e.preventDefault();
    const bad = !words.trim() ? "words" : email.trim() && !looksLikeEmail(email) ? "email" : "";
    setWrong(bad);
    if (bad) form.current!.querySelector<HTMLElement>(`#${bad}`)!.focus();
    else setShown(true);
  };

  const picture = p && (
    <div data-testid="letter-piece" className="flex min-h-[4.5rem] flex-wrap items-center gap-x-5">
      <div className={cn("w-32 shrink-0", (p.category !== "bracelets" || p.options.initial) && "w-24")}><LaidPiece product={p} sel={{}} place="list" eager /></div>
      <p className="font-serif text-name">{p.name}</p>
      {!shown && <button type="button" onClick={() => { setPiece(null); form.current!.querySelector<HTMLElement>("input:checked, input")!.focus(); }} aria-label={`Remove ${p.name} from the letter`} className="link ml-auto min-h-11 px-1">Remove</button>}
    </div>
  );

  if (shown)
    return (
      <div>
        <p ref={said} tabIndex={-1} data-testid="not-sent" className="outline-none"><span className="font-medium">Nothing was sent.</span> <span className="text-soft">In the live shop this would reach the owner.</span></p>
        <article data-testid="letter" aria-label="Your letter" className="mt-4 bg-raised p-6 sm:p-10 lg:p-14">
          {t && <p className="text-soft">About: <span className="text-ink">{t.label}</span></p>}
          {picture && <div className="mt-2">{picture}</div>}
          {several && (many || date) && <p className="mt-1 text-soft">{[many && `How many: ${many}`, date && `Needed by: ${date}`].filter(Boolean).join(". ")}</p>}
          <p data-testid="letter-words" className={cn(serif, "whitespace-pre-wrap [overflow-wrap:anywhere]", (t || p) && "mt-6")}>{words}</p>
          {name.trim() && <p className={cn(serif, "mt-6")}>{name}</p>}
          <p className="mt-8 border-t border-line pt-4 text-soft [overflow-wrap:anywhere]">{email.trim() ? <>Reply to: <span className="text-ink">{email.trim()}</span></> : "No reply address."}</p>
        </article>
        <Button variant="outline" size="lg" className="mt-5 max-sm:w-full" onClick={() => setShown(false)}>Edit</Button>
      </div>
    );

  return (
    <form ref={form} noValidate onSubmit={see} aria-label="Your letter" className="bg-raised p-6 sm:p-10 lg:p-14">
      <fieldset>
        <legend className="text-soft">I am writing about</legend>
        <div className="mt-1 flex flex-wrap gap-x-7">
          {TOPICS.map((x) => (
            <label key={x.id} className="group relative inline-flex min-h-11 cursor-pointer items-center focus-inside">
              <input type="radio" name="about" value={x.id} checked={topic === x.id} onChange={() => setTopic(x.id)} className="sr-only" />
              <span className={choiceClass(topic === x.id)}>{x.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {t && (
        <div data-testid="answer" className="mt-3 text-pretty">
          <p>{t.answer} <Link href={t.href} className="link whitespace-nowrap py-3">{t.link}</Link></p>
        </div>
      )}
      {several && (
        <div className="mt-5 grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <label className="block text-soft">Which piece
            <select value={piece ?? ""} onChange={(e) => setPiece(e.target.value || null)} className={line}>
              <option value="">Not sure yet</option>
              {CATEGORY_IDS.map((id) => <optgroup key={id} label={CATEGORIES[id].label}>{PRODUCTS.filter((x) => x.category === id).map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</optgroup>)}
            </select>
          </label>
          <label className="block text-soft">How many<input type="number" inputMode="numeric" min={2} max={999} value={many} onChange={(e) => setMany(e.target.value)} className={line} /></label>
          <label className="block text-soft">Needed by<input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={line} /></label>
        </div>
      )}
      {picture && <div className="mt-5">{picture}</div>}

      <label htmlFor="words" className="mt-6 block text-soft">Your message</label>
      <div className={cn("mt-1 border-b focus-within:outline focus-within:outline-2 focus-within:outline-offset-[3px] focus-within:outline-lacquer", wrong === "words" ? "border-error" : "border-edge")}>
        <GrowingField id="words" value={words} onChange={(v) => { setWords(v); if (wrong === "words") setWrong(""); }} maxLength={1000} required aria-invalid={wrong === "words"} aria-describedby={wrong === "words" ? "words-wrong" : undefined} text={cn(serif, "min-h-[9.5rem] max-h-[80rem] py-2")} />
      </div>
      {wrong === "words" && <p id="words-wrong" className="mt-3 text-error">Write a few words first.</p>}
      {topic === "size" && mine && !words.includes(mine) && (
        <button type="button" onClick={() => setWords((w) => [w.trimEnd(), mine].filter(Boolean).join(" "))} aria-label={`Add my wrist, ${wristSpoken(wrist!)} in`} className="link min-h-11">Add my wrist, {wristText(wrist!)} in</button>
      )}

      <div className="mt-6 grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2">
        <Line label="Your name (optional)" id="name" value={name} onChange={setName} autoComplete="name" />
        <div>
          <Line label="Reply email (optional)" id="email" type="email" value={email} onChange={(v) => { setEmail(v); if (wrong === "email") setWrong(""); }} autoComplete="email" aria-invalid={wrong === "email"} aria-describedby={wrong === "email" ? "email-wrong" : undefined} />
          {wrong === "email" && <p id="email-wrong" className="mt-2 text-error">This address looks incomplete. It should read like name@example.com.</p>}
        </div>
      </div>
      <Button type={ready ? "submit" : "button"} size="lg" className="needs-js mt-8 max-sm:w-full">See the letter</Button>
      <noscript><p className="mt-8">Trying the letter needs JavaScript. Nothing would be sent either way.</p></noscript>
    </form>
  );
}

/** A field on a hairline. What was typed before the page was ready is kept. */
function Line({ label, value, onChange, ...rest }: Omit<React.ComponentProps<"input">, "value" | "onChange"> & { label: string; value: string; onChange: (v: string) => void }) {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (field.current!.value !== value) onChange(field.current!.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page starts to listen
  }, []);
  return <label className="block text-soft">{label}<input ref={field} value={value} onChange={(e) => onChange(e.target.value)} maxLength={120} className={line} {...rest} /></label>;
}
