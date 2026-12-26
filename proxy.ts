import { NextResponse, type NextRequest } from "next/server";
import { parseItemsParam } from "@/lib/catalog";
import { encodeStack, STACK_COOKIE, STACK_MAX_AGE } from "@/lib/stack-cookie";

/** Opening a shared /stack?items= link with no stack of your own adopts it on the
 *  response itself — no dependence on client JS having hydrated. */
export function proxy(req: NextRequest) {
  const shared = parseItemsParam(req.nextUrl.searchParams.get("items") ?? undefined);
  const res = NextResponse.next();
  if (!shared || shared.length === 0) return res;
  let mine: unknown = [];
  try {
    const raw = req.cookies.get(STACK_COOKIE)?.value;
    mine = raw ? JSON.parse(decodeURIComponent(raw)) : [];
  } catch {}
  if (Array.isArray(mine) && mine.length > 0) return res; // the page offers "Make this my stack"
  res.cookies.set(STACK_COOKIE, encodeStack(shared), { path: "/", sameSite: "lax", maxAge: STACK_MAX_AGE });
  return res;
}

export const config = { matcher: "/stack" };
