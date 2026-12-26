/** The owner's own endpoint for live styling notes, or null when this deployment has none. Server only. */
export function sharedWriter(): string | null {
  const v = process.env.DEMO_LLM_URL;
  return v && /^https?:\/\//.test(v) ? v.replace(/\/+$/, "") : null;
}
