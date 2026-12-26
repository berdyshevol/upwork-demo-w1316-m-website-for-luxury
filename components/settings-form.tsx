"use client";
import { useEffect, useState } from "react";
import { clearByok, loadByok, PROVIDERS, saveByok, type ProviderId } from "@/lib/llm";
import { Button } from "@/components/ui/button";

export function SettingsForm() {
  const [provider, setProvider] = useState<ProviderId>("anthropic");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(PROVIDERS[0].models[0]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const v = loadByok();
    const p = PROVIDERS.find((x) => x.id === v?.provider);
    if (v && p) {
      setProvider(p.id);
      setApiKey(v.apiKey);
      setModel(p.models.includes(v.model) ? v.model : p.models[0]);
    }
  }, []);

  const current = PROVIDERS.find((p) => p.id === provider)!;
  const field = "mt-2 h-12 w-full border border-sand bg-white/60 px-3 text-sm outline-none focus:border-espresso";

  return (
    <form
      className="mt-12 space-y-7"
      onSubmit={(e) => {
        e.preventDefault();
        if (!apiKey.trim()) {
          setStatus("Paste a key first.");
          return;
        }
        saveByok({ provider, apiKey: apiKey.trim(), model });
        setStatus("Saved in this browser only. Styling notes now use your key.");
      }}
    >
      <div>
        <label htmlFor="provider" className="eyebrow">Provider</label>
        <select
          id="provider"
          value={provider}
          onChange={(e) => {
            const p = PROVIDERS.find((x) => x.id === e.target.value)!;
            setProvider(p.id);
            setModel(p.models[0]);
            setStatus("");
          }}
          className={field}
        >
          {PROVIDERS.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="api-key" className="eyebrow">{current.label} API key</label>
        <input
          id="api-key"
          type="password"
          autoComplete="off"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={provider === "anthropic" ? "sk-ant-…" : provider === "openai" ? "sk-…" : "AIza…"}
          className={field}
        />
      </div>
      <div>
        <label htmlFor="model" className="eyebrow">Model</label>
        <select id="model" value={model} onChange={(e) => setModel(e.target.value)} className={field}>
          {current.models.map((m, i) => (
            <option key={m} value={m}>{m}{i === 0 ? " (default)" : ""}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap gap-3 pt-2">
        <Button type="submit" size="lg">Save</Button>
        <Button
          type="button"
          size="lg"
          variant="outline"
          onClick={() => {
            clearByok();
            setApiKey("");
            setStatus("Key cleared. Styling notes fall back to the shared key or atelier notes.");
          }}
        >
          Clear key
        </Button>
      </div>
      <p className="min-h-6 text-sm text-taupe" aria-live="polite">{status}</p>
    </form>
  );
}
