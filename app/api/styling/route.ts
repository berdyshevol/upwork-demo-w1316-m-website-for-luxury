import { NextResponse } from "next/server";
import { sanitizeStack } from "@/lib/catalog";
import { buildPrompt, cleanOccasion } from "@/lib/styling";

export const dynamic = "force-dynamic";

function sharedBase(): string | null {
  const v = process.env.DEMO_LLM_URL;
  return v && /^https?:\/\//.test(v) ? v.replace(/\/+$/, "") : null;
}

/** GET            -> { shared: boolean }  (is the author's shared fallback configured?)
 *  GET ?id=<n>    -> one poll of a queued job: { status, response?, error? } */
export async function GET(req: Request) {
  const base = sharedBase();
  const id = new URL(req.url).searchParams.get("id");
  if (id === null) return NextResponse.json({ shared: !!base });
  if (!base) return NextResponse.json({ status: "error", error: "Shared fallback is off." });
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ status: "error", error: "Bad job id." }, { status: 400 });
  try {
    const res = await fetch(`${base}/${id}`, { cache: "no-store" });
    if (!res.ok) return NextResponse.json({ status: "error", error: `Shared endpoint returned ${res.status}.` });
    const job = (await res.json()) as { status?: string; response?: string; error?: string };
    if (job.status === "running" || job.status === "queued" || job.status === "pending") {
      return NextResponse.json({ status: "running" });
    }
    if (job.status === "done" && typeof job.response === "string" && job.response.trim()) {
      return NextResponse.json({ status: "done", response: job.response.trim() });
    }
    return NextResponse.json({ status: "error", error: job.error || "The shared key could not answer." });
  } catch {
    return NextResponse.json({ status: "error", error: "Could not reach the shared endpoint." });
  }
}

/** POST { slugs, occasion } -> { mode: 'off' } | { mode: 'queued', id } | { mode: 'rate-limited' } | { mode: 'error' } */
export async function POST(req: Request) {
  const base = sharedBase();
  if (!base) return NextResponse.json({ mode: "off" });
  let body: { slugs?: unknown; occasion?: unknown } = {};
  try {
    body = await req.json();
  } catch {}
  const slugs = sanitizeStack(body.slugs);
  const occasion = cleanOccasion(typeof body.occasion === "string" ? body.occasion : "");
  const prompt = buildPrompt(slugs, occasion);
  try {
    const created = await fetch(base, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prompt, profile: "simple" }),
      cache: "no-store",
    });
    if (created.status === 429) return NextResponse.json({ mode: "rate-limited" });
    if (!created.ok) return NextResponse.json({ mode: "error", error: `Shared endpoint returned ${created.status}.` });
    const { id } = (await created.json()) as { id?: number | string };
    if (id === undefined || id === null) return NextResponse.json({ mode: "error", error: "No job id returned." });
    return NextResponse.json({ mode: "queued", id: String(id) });
  } catch {
    return NextResponse.json({ mode: "error", error: "Could not reach the shared endpoint." });
  }
}
