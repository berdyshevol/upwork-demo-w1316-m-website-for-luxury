# Elevé: a jewelry shop you own

Live demo: https://upwork-demo-w1316-m-website-for-lux.vercel.app

A working preview of a shop for stackable bracelets that is ready to grow into necklaces, earrings and rings. It does not use a subscription shop platform: the site and its code belong to the owner. "Elevé" is a placeholder brand; products, prices and policies are samples.

## What works

- **Shop** (`/shop`, `/shop/bracelets`, `/shop/necklaces`, `/shop/earrings`, `/shop/rings`): filters by type, material, colour, wrist size, bead and price, with counts; five sort orders. The view is kept in the address, so it can be shared.
- **Product pages** (`/product/<slug>`): metal, size, length or letter, with a live price per choice, sold-out choices, a size finder, and matching pieces. The chosen variant is in the address.
- **Build your stack** (`/stack`): add, reorder, resize and change bracelets, see them on a wrist, share the stack by link, add all of it to the cart. An optional styling note can be written by AI (see below).
- **Ready-made stacks and gift sets** (`/stacks`, `/gifts`): every piece is shown, priced, linked and can be swapped.
- **Cart** (drawer and `/cart`): quantities, free-shipping progress, gift wrap and message, matching suggestions.
- **Demo checkout** (`/checkout`): clearly marked. It asks for no address and no card; nothing is charged or sent.
- **Search, wishlist, size guide, care, shipping, questions, contact.** The contact form sends nothing in this demo.

No login and no keys are needed.

## Changing the catalogue

| To change | Edit |
|---|---|
| Products, prices, stock | `data/products.json` |
| Ready-made stacks and gift sets | `data/bundles.json` |
| Kinds of options (metal, size, length, letter, ring size) | `lib/options.ts` |
| Bead materials and their colours | `lib/beads.ts` |
| Brand name, shipping and return terms | `lib/site.ts` |

A new jewelry type is one entry in `CATEGORIES` (`lib/catalog.ts`) plus its products. Pages, filters, search and cart follow from the data. Each strand is described as a repeating bead pattern, and the site draws its own pictures from it.

## Where the visitor's data lives

Cart, stack, wishlist and gift note are kept in cookies in the visitor's own browser, as short references such as `aurelia~silver~petite`. Names and prices always come from the catalogue. Nothing is held in server memory, so the demo behaves the same on any server instance. A stack link (`/stack?items=aurelia,marisol~silver`) carries the whole stack.

## AI styling note (optional)

- Without a key, the request goes to the author's shared queue if the deployment sets `DEMO_LLM_URL`. If that is off, slow or busy, the visitor gets a prepared note.
- With their own key (`/settings`, Anthropic, OpenAI or Google), the call goes from the browser straight to the provider. The key is stored only in that browser.

## Run and test

```bash
pnpm install
pnpm dev                                   # http://localhost:3000
pnpm exec playwright install chromium
pnpm test                                  # desktop and phone width; DEMO_TEST_PORT changes the port
```

The tests never call a real AI model.
