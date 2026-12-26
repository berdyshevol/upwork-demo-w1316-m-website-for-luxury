// Shared by server (lib/store.ts) and browser (stack builder). The stack is
// visitor state, so it lives in this cookie and in the share URL — never in server memory.
export const STACK_COOKIE = "eleve-stack";
export const STACK_MAX_AGE = 60 * 60 * 24 * 30;

export function encodeStack(slugs: string[]): string {
  return encodeURIComponent(JSON.stringify(slugs));
}

/** Synchronous browser write, so a reload a millisecond after a click still sees it. */
export function writeStackCookieClient(slugs: string[]) {
  document.cookie = `${STACK_COOKIE}=${encodeStack(slugs)}; Path=/; Max-Age=${STACK_MAX_AGE}; SameSite=Lax`;
}
