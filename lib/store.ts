import { cookies } from "next/headers";
import { sanitizeStack } from "./catalog";
import { encodeStack, STACK_COOKIE, STACK_MAX_AGE } from "./stack-cookie";

// Visitor state lives in a cookie (ADR 0001) — never in server memory.
export async function readStack(): Promise<string[]> {
  const raw = (await cookies()).get(STACK_COOKIE)?.value;
  if (!raw) return [];
  try {
    return sanitizeStack(JSON.parse(decodeURIComponent(raw)));
  } catch {
    return [];
  }
}

/** ONLY callable from a server action or route handler. Not httpOnly: the
 *  configurator also writes it synchronously from the browser. Holds slugs only. */
export async function writeStack(slugs: string[]): Promise<string[]> {
  const clean = sanitizeStack(slugs);
  (await cookies()).set(STACK_COOKIE, encodeStack(clean), {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    maxAge: STACK_MAX_AGE,
  });
  return clean;
}
