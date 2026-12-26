"use client";
import { generateText, type LanguageModel } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { buildPrompt, mockNote, SYSTEM_PROMPT } from "./styling";

export type ProviderId = "anthropic" | "openai" | "google";

export interface Byok {
  provider: ProviderId | "mock";
  apiKey: string;
  model: string;
}

export const PROVIDERS: { id: ProviderId; label: string; models: string[] }[] = [
  { id: "anthropic", label: "Anthropic", models: ["claude-haiku-4-5", "claude-sonnet-4-6", "claude-opus-4-7"] },
  { id: "openai", label: "OpenAI", models: ["gpt-4o-mini", "gpt-4o", "o1-mini"] },
  { id: "google", label: "Google", models: ["gemini-2.0-flash", "gemini-2.5-pro"] },
];

export const BYOK_KEY = "byok";

export function loadByok(): Byok | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(BYOK_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Byok;
    if (!v || typeof v.apiKey !== "string" || !v.apiKey || !v.provider) return null;
    return v;
  } catch {
    return null;
  }
}

export function saveByok(v: Byok) {
  window.localStorage.setItem(BYOK_KEY, JSON.stringify({ provider: v.provider, apiKey: v.apiKey, model: v.model }));
}

export function clearByok() {
  window.localStorage.removeItem(BYOK_KEY);
}

/** Browser-side model instance: the call goes browser -> provider with the visitor's own key. */
export function getModel(cfg: Byok): LanguageModel {
  switch (cfg.provider) {
    case "anthropic":
      return createAnthropic({
        apiKey: cfg.apiKey,
        headers: { "anthropic-dangerous-direct-browser-access": "true" },
      })(cfg.model);
    case "openai":
      return createOpenAI({ apiKey: cfg.apiKey })(cfg.model);
    case "google":
      return createGoogleGenerativeAI({ apiKey: cfg.apiKey })(cfg.model);
    default:
      throw new Error(`Unknown provider ${cfg.provider}`);
  }
}

export async function generateStylingNote(cfg: Byok, slugs: string[], occasion: string): Promise<string> {
  if (cfg.provider === "mock") {
    // Test-only deterministic stub; apiKey "fail" simulates a provider error.
    await new Promise((r) => setTimeout(r, 150));
    if (cfg.apiKey === "fail") throw new Error("mock provider failure");
    return mockNote(slugs, occasion);
  }
  const { text } = await generateText({
    model: getModel(cfg),
    system: SYSTEM_PROMPT,
    prompt: buildPrompt(slugs, occasion),
    maxOutputTokens: 400,
  });
  if (!text.trim()) throw new Error("empty response");
  return text.trim();
}
