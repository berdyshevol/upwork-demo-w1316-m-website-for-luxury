import { NextResponse, type NextRequest } from "next/server";
import { parseItemsParam } from "@/lib/catalog";
import { COOKIES, decodeStack, MAX_AGE } from "@/lib/shop-state";

/** Opening a shared /stack?items= link with no stack of your own adopts it on the
 *  response itself, so it does not depend on scripts having loaded. */
export function proxy(req: NextRequest) {
  const shared = parseItemsParam(req.nextUrl.searchParams.get("items") ?? undefined);
  const res = NextResponse.next();
  if (!shared || shared.length === 0) return res;
  // With a stack of their own, the page offers "Make this my stack" instead.
  if (decodeStack(req.cookies.get(COOKIES.stack)?.value).length > 0) return res;
  res.cookies.set(COOKIES.stack, JSON.stringify(shared), { path: "/", sameSite: "lax", maxAge: MAX_AGE });
  return res;
}

// Prefetching a link must not change anybody's stack.
export const config = {
  matcher: [{
    source: "/stack",
    missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }],
  }],
};
