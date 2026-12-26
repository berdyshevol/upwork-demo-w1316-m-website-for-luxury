# Elevé: a jewelry shop you own

Live demo: https://upwork-demo-w1316-m-website-for-lux.vercel.app

A working preview of a shop for stackable bracelets that is ready to grow into necklaces, earrings and rings. It does not use a subscription shop platform: the site and its code belong to the owner. "Elevé" is a placeholder brand; products, prices and policies are samples.

Good places to start: [the home page](https://upwork-demo-w1316-m-website-for-lux.vercel.app) and its wrist slider, [the bead tray in the shop](https://upwork-demo-w1316-m-website-for-lux.vercel.app/shop/bracelets), [a bracelet page](https://upwork-demo-w1316-m-website-for-lux.vercel.app/product/aurelia), [the stack builder](https://upwork-demo-w1316-m-website-for-lux.vercel.app/stack) and [a gift](https://upwork-demo-w1316-m-website-for-lux.vercel.app/gifts). No login and no keys are needed.

## The idea: strung to your wrist

A jeweller sizes a bracelet on a tapered rod called a mandrel. The shop has one: green-black lacquer with an inlaid inch scale, and the real bracelet on it. Slide it to your wrist and beads run up the cord, while size, bead count and price follow. The site remembers the wrist, and from then on every bracelet, card and quick add is in that size.

- The bracelets are drawn live by the site's own renderer (`components/mandrel/`, plain WebGL2, no 3D library, about 13 KB). Every bead is lit and reflects its real neighbours.
- It is drawn to scale from the catalogue: bead size, pattern and count. A new bracelet in `data/products.json` appears on the mandrel by itself.
- The page never depends on it. The server sends a finished picture; the live version loads when the browser is idle and takes over only if it runs smoothly. On a slow device, without WebGL or after a lost graphics context, the pictures stay and every control still works. Reduced motion gets no animation.

## What works

- **Home, bracelet pages, `/stack`**: the mandrel. Drag the picture or use the slider, 5 to 7 in by eighths. Tap a strand to stretch it. "Wear it with" puts matching pieces beside the first and adds them all to the bag.
- **Home** below the mandrel: five loose strands at one scale, each a link to its bracelet; a chooser for the ready-made stacks that adds a whole stack to the bag; necklace, earrings and ring at their true relative size.
- **Honest sizes**: with a saved wrist every price is the price of that size, in search too. A piece that is not made in it is named and left out of a stack's price and button; no size is changed silently. The gift page, and the budget links from it (`/shop?for=gift`), ignore the buyer's own wrist.
- **Shop** (`/shop`, `/shop/bracelets`, `/shop/necklaces`, `/shop/earrings`, `/shop/rings`): pick beads from a jeweller's tray, a metal and a pearl or stone, and the collection restrings itself. Sort and filter adds wrist size, bead size and price, with live counts and five sort orders. Sorting and the price filter always use the price printed on the card. The view is kept in the address, so it can be shared.
- **Buying from the shop page**: Add asks only for what is not known yet, a size, a letter, a length or a ring size, and never guesses. The first size is remembered. Pieces go in one after another without the bag opening; a bar at the bottom shows the last one, with undo.
- **Product pages** (`/product/<slug>`): one buying row with metal, bead size, wrist, length, ring size or letter. A choice that costs more, is sold out or is not made says so before it is chosen, and a letter is never guessed. On a phone the front of the strands stays in view while pieces are put on, and a buy button is always in sight. "How to measure" opens on the page. Below, the same beads enlarged to about ten times their size with a true 10 mm mark, care for each material in the piece, and the pieces made to match. The chosen variant is in the address.
- **Build a stack** (`/stack`): up to seven strands on the mandrel. Add, reorder, remove with undo, change metals, size all of them with one slider, share by link, add everything to the bag. A strand with a letter asks which one before the stack can go into the bag, also when it comes from a shared link. "How should you wear it?" shows a prepared note for the stack (see "Styling note" below).
- **Ready-made stacks and gift sets** (`/stacks`, `/gifts/<slug>`): every piece is shown, priced, linked and can be swapped. A gift set asks for the size and the letter and never guesses them; a piece with a letter that is swapped into a stack asks for it too.
- **Gifts** (`/gifts`): write the card first, on the card itself; the words are the ones in the bag and at checkout. Then say who it is for and, once, her bracelet size, or measure a bracelet she already wears. Four pieces, one tap each. An add from here marks the order as a gift, with undo. The person and the size are in the address (`/gifts?who=friend&size=classic`) and work without JavaScript. The buyer's own wrist is neither used nor changed.
- **About** (`/about`): four strands on the bench, from finished to just begun; what the materials are and are not; and, for the owner, what is owned and what still costs money.
- **Contact** (`/contact`): one sheet with topics that answer from the shop's own terms and size table. "See the letter" shows it as the owner would receive it. In this demo nothing is sent or stored. A question about a size brings the piece along (`/contact?about=size&piece=aurelia`).
- **Bag** (drawer and `/cart`): the order laid out as real strands at one scale, one for each bracelet up to three. Quantities, removal with undo, and "Change" for size, metal, letter or length in place. What was just added comes first in the drawer. A bead on a cord shows how far free shipping is. One matching piece is offered, and "makes shipping free" is said only when it is true for every size. With a saved wrist, a piece in another size gets one quiet line with a fix. The gift message is written on the card itself and shown again, word for word, at checkout and on the order.
- **Demo checkout** (`/checkout`): clearly marked. It asks for no address and no card; nothing is charged or sent. Delivery times are worked out from the numbers in `lib/site.ts`, the same ones every other page uses.
- **Search, wishlist, size guide, care, shipping, questions.**

What it does not do yet: take a payment, send an email or keep orders. Those need the owner's own payment, email and database accounts, and are the next step towards a real shop.

## Changing the catalogue

| To change | Edit |
|---|---|
| Products, prices, stock | `data/products.json` |
| Ready-made stacks and gift sets | `data/bundles.json` |
| Care advice, on product pages, `/care` and `/about` | `lib/care.ts` |
| Who a gift is for, and the pieces shown | `lib/gifts.ts` |
| Contact topics and their answers | `lib/contact.ts` |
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
node scripts/render-stills.mjs line/      # only one kind: card/, bead/, bench/, macro/, set/, stage/ or line/
```

The deployment does not run this. A test fails if a picture is missing. `bead/` holds the thirteen beads of the tray, three of them also twice as large for the about page (`*-384.webp`), `bench/` the four strands at the top of the about page (`scripts/bench-scene.ts`; drawn on the page colour, so draw it again if that changes), `card/*-1440.webp` the large pictures of a piece shown alone. `line/` holds the loose strands of the home page and the short pieces in the shop menu, `set/*-1600.webp` the large stack pictures. Gift sets that lie side by side are placed in `scripts/set-scenes.ts`. `macro/` holds the enlarged strips of the product pages. They are our own renderings too, not photographs: the same beads from the same renderer, with a softer lamp for the close distance (`scripts/macro-look.ts`). Designs strung alike share one strip. Which strands appear on the home page is one list, `LOOSE_STRANDS` in `lib/renders.ts`.

Where the owner's own photographs can go later: first the large stack picture on the home page (`BigSetPicture` in `components/picture.tsx`), for example a stack worn on a wrist; then the product cards (`ProductPicture` in the same file). The owner's story and one good photograph belong in the second section of `app/about/page.tsx`. Cool, soft daylight suits the page colour best.

## Where the visitor's data lives

Bag, stack, wishlist, gift note and wrist size are kept in cookies in the visitor's own browser, as short references such as `aurelia~silver~petite`. A letter is always named (`cordelia-initial~A`); without one the piece still waits for its letter. Names and prices always come from the catalogue. Nothing is held in server memory, so the demo behaves the same on any server instance. A stack link (`/stack?items=aurelia,marisol~silver`) carries the whole stack.

## Styling note

- As shipped, the note in the stack builder is a prepared one: our own sentences, put together for the pieces and the occasion (`lib/styling.ts`). It needs no key, and the page calls it a prepared note.
- Live notes are the owner's choice. If the deployment sets `DEMO_LLM_URL` to a queue of its own, notes are written there by AI and the page says so. When it is slow or busy, the visitor gets a prepared note.
- `/settings` is a page for the owner to try live notes with a key of their own (Anthropic, OpenAI or Google). No page links to it for shoppers. The key is stored only in that browser, and the call goes from the browser straight to the provider.

## Run and test

```bash
pnpm install
pnpm dev                                   # http://localhost:3000
pnpm exec playwright install chromium
pnpm test                                  # desktop and phone width; DEMO_TEST_PORT changes the port
```

The tests never call a real AI model. To test a production build that is already running, set `DEMO_BASE_URL`; this also measures the frame rate and the size of the live stage. Tests of the live picture skip themselves where there is no graphics chip.

It is a standard Next.js app with no environment variables required, so it runs on any host that runs Node:

```bash
pnpm build && pnpm start
```

## Credits

There are no photographs and no third-party images on this site, so there are no photo credits to give: every picture is our own rendering. The fonts are Baskervville and Hanken Grotesk, both under the SIL Open Font License. Details are in [CREDITS.md](CREDITS.md).
