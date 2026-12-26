# Elevé — Luxury Bracelet Storefront Demo

## Live demo

https://upwork-demo-w1316-m-website-for-lux.vercel.app


A design preview of an owned-outright storefront for stackable beaded bracelets. It runs on Next.js with no subscription commerce platform.

## What it demonstrates

- **Editorial catalog** (`/`, `/shop`): nine seeded bracelets with drawn imagery, material detail and price. Serif headings and a muted ivory, linen, espresso and gold palette.
- **Product detail** (`/product/[slug]`): a gallery with three views, an enlarge dialog, the full description, and Add to stack.
- **Build Your Stack configurator** (`/stack`): add, repeat, remove and clear bracelets, with a live wrist preview and a running total.
- **Persistence without a database**: the stack is a list of slugs in a cookie (`eleve-stack`), so it survives navigation and reloads on any serverless instance. Nothing is held in server memory (see `.claude/adr/0001`).
- **Shareable stack link**: `/stack?items=aurelia,marisol,...` opens the same stack in any browser. If the visitor has no stack yet, the link becomes their stack.
- **AI styling note**: the visitor names an occasion ("a summer wedding") and gets a note written for their bracelets.
  - **Bring your own key** (`/settings`): pick Anthropic, OpenAI or Google, a model, and paste a key. The key is stored only in `localStorage.byok`, and the call goes from the browser straight to the provider through the Vercel AI SDK.
  - **No key**: the request goes through `/api/styling` to the author's shared, queued endpoint, if the deployment sets `DEMO_LLM_URL`. That path is slow, and the UI says so and shows progress.
  - **Fallback**: if the shared endpoint is unavailable, fails, rate-limits or takes longer than 3 minutes, or a key fails, the visitor gets seeded atelier copy. They never see an error or a blank panel.

Checkout, payments, accounts and a CMS are out of scope.

## Run locally

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

Optional: set `DEMO_LLM_URL` in the server environment to turn on the shared AI fallback. It holds no credential, and no provider API keys are ever read on the server.

## Tests

```bash
pnpm exec playwright install --with-deps chromium
pnpm test           # Playwright acceptance tests; uses DEMO_TEST_PORT or 3000
```

The tests stub the LLM with a `mock` provider in `localStorage.byok` and run with `DEMO_LLM_URL` unset, so they never call a real model.
