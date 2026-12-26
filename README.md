# Elevé: a jewelry shop you own

Live demo: https://upwork-demo-w1316-m-website-for-lux.vercel.app

A working preview of a shop for stackable bracelets that is ready to grow into necklaces, earrings and rings. It does not use a subscription shop platform: the site and its code belong to the owner. "Elevé" is a placeholder brand; products, prices and policies are samples.

## The idea: strung to your wrist

A jeweller sizes a bracelet on a tapered rod called a mandrel. The shop has one: green-black lacquer with an inlaid inch scale, and the real bracelet on it. Slide it to your wrist and beads run up the cord, while size, bead count and price follow. The site remembers the wrist, and from then on every bracelet, card and quick add is in that size.

- The bracelets are drawn live by the site's own renderer (`components/mandrel/`, plain WebGL2, no 3D library, about 13 KB). Every bead is lit and reflects its real neighbours.
- It is drawn to scale from the catalogue: bead size, pattern and count. A new bracelet in `data/products.json` appears on the mandrel by itself.
- The page never depends on it. The server sends a finished picture; the live version loads when the browser is idle and takes over only if it runs smoothly. On a slow device, without WebGL or after a lost graphics context, the pictures stay and every control still works. Reduced motion gets no animation.

## What works

- **Home, bracelet pages, `/stack`**: the mandrel. Drag the picture or use the slider, 5 to 7 in by eighths. Tap a strand to stretch it. "Wear it with" puts matching pieces beside the first and adds them all to the bag.
- **Home** below the mandrel: five loose strands at one scale, each a link to its bracelet; a chooser for the ready-made stacks that adds a whole stack to the bag; necklace, earrings and ring at their true relative size.
- **Honest sizes**: with a saved wrist every price is the price of that size. A piece that is not made in it is named and left out of a stack's price and button; no size is changed silently. Cards on the gift page, and the budget links from it (`/shop?for=gift`), ignore the buyer's own wrist and always ask for a size.
- **Shop** (`/shop`, `/shop/bracelets`, `/shop/necklaces`, `/shop/earrings`, `/shop/rings`): pick beads from a jeweller's tray, a metal and a pearl or stone, and the collection restrings itself. Sort and filter adds wrist size, bead size and price, with live counts and five sort orders. Sorting and the price filter always use the price printed on the card. The view is kept in the address, so it can be shared.
- **Buying from the shop page**: Add asks only for what is not known yet, a size, a letter, a length or a ring size, and never guesses. The first size is remembered. Pieces go in one after another without the bag opening; a bar at the bottom shows the last one, with undo.
- **Product pages** (`/product/<slug>`): one buying row with metal, bead size, wrist, length, ring size or letter. A choice that costs more, is sold out or is not made says so before it is chosen, and a letter is never guessed. On a phone the front of the strands stays in view while pieces are put on, and a buy button is always in sight. "How to measure" opens on the page. Below, the same beads enlarged to about ten times their size with a true 10 mm mark, care for each material in the piece, and the pieces made to match. The chosen variant is in the address.
- **Build a stack** (`/stack`): up to seven strands on the mandrel. Add, reorder, remove with undo, change metals, size all of them with one slider, share by link, add everything to the bag. An optional styling note can be written by AI (see below).
- **Ready-made stacks and gift sets** (`/stacks`, `/gifts`): every piece is shown, priced, linked and can be swapped.
- **Bag** (drawer and `/cart`): the order laid out as real strands at one scale, one for each bracelet up to three. Quantities, removal with undo, and "Change" for size, metal, letter or length in place. What was just added comes first in the drawer. A bead on a cord shows how far free shipping is. One matching piece is offered, and "makes shipping free" is said only when it is true for every size. With a saved wrist, a piece in another size gets one quiet line with a fix. The gift message is written on the card itself and shown again, word for word, at checkout and on the order.
- **Demo checkout** (`/checkout`): clearly marked. It asks for no address and no card; nothing is charged or sent. Delivery times are worked out from the numbers in `lib/site.ts`, the same ones every other page uses.
- **Search, wishlist, size guide, care, shipping, questions, contact.** The contact form sends nothing in this demo.

No login and no keys are needed.

## Changing the catalogue

| To change | Edit |
|---|---|
| Products, prices, stock | `data/products.json` |
| Ready-made stacks and gift sets | `data/bundles.json` |
| Care advice, on product pages and `/care` | `lib/care.ts` |
| Kinds of options (metal, size, length, letter, ring size) | `lib/options.ts` |
| Bead materials: names, and the order of the bead tray | `lib/beads.ts` |
| How a material looks in the pictures | `components/mandrel/looks.ts` |
| Colours, type and spacing of the site | `tailwind.config.ts`, `app/globals.css` |
| Brand name, shipping and return terms | `lib/site.ts` |

Designs that differ only in bead size share a `line` in `data/products.json` and then link to each other. A new material does not compile until it has a look (`components/mandrel/looks.ts`) and care advice (`lib/care.ts`).

A new jewelry type is one entry in `CATEGORIES` (`lib/catalog.ts`) plus its products. Pages, filters, search and bag follow from the data. On `/shop` it gets its own section, as wide as its pieces need; with one to three pieces its page shows them large, with what goes with them; from the fourth piece on it gets the bead tray and the filters.

## The pictures

No picture is a photograph. All of them, in `public/renders/`, are our own renderings, made by the same renderer, camera and light as the live mandrel. After changing products, sets or materials, draw them again on a computer with a graphics chip and commit the result:

```bash
node scripts/render-stills.mjs            # everything, a few minutes
node scripts/render-stills.mjs marisol    # only what has "marisol" in its name
node scripts/render-stills.mjs line/      # only one kind: card/, bead/, macro/, set/, stage/ or line/
```

The deployment does not run this. A test fails if a picture is missing. `bead/` holds the thirteen beads of the tray, `card/*-1440.webp` the large pictures of a piece shown alone. `line/` holds the loose strands of the home page and the short pieces in the shop menu, `set/*-1600.webp` the large stack pictures. `macro/` holds the enlarged strips of the product pages. They are our own renderings too, not photographs: the same beads from the same renderer, with a softer lamp for the close distance (`scripts/macro-look.ts`). Designs strung alike share one strip. Which strands appear on the home page is one list, `LOOSE_STRANDS` in `lib/renders.ts`.

Where the owner's own photographs can go later: first the large stack picture on the home page (`BigSetPicture` in `components/picture.tsx`), for example a stack worn on a wrist; then the product cards (`ProductPicture` in the same file). Cool, soft daylight suits the page colour best.

## Where the visitor's data lives

Bag, stack, wishlist, gift note and wrist size are kept in cookies in the visitor's own browser, as short references such as `aurelia~silver~petite`. Names and prices always come from the catalogue. Nothing is held in server memory, so the demo behaves the same on any server instance. A stack link (`/stack?items=aurelia,marisol~silver`) carries the whole stack.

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

The tests never call a real AI model. To test a production build that is already running, set `DEMO_BASE_URL`; this also measures the frame rate and the size of the live stage. Tests of the live picture skip themselves where there is no graphics chip.
