import { cookies } from "next/headers";
import { cleanWrist } from "./wrist";
import { COOKIES, decodeCart, decodeGift, decodeOrder, decodeStack, decodeWishlist, type Order, type ShopState } from "./shop-state";

/** The visitor's saved state, for the first render. The browser writes these cookies itself. */
export async function readShop(): Promise<ShopState> {
  const jar = await cookies();
  const raw = (k: keyof typeof COOKIES) => jar.get(COOKIES[k])?.value;
  return {
    cart: decodeCart(raw("cart")),
    stack: decodeStack(raw("stack")),
    wishlist: decodeWishlist(raw("wishlist")),
    gift: decodeGift(raw("gift")),
    wrist: cleanWrist(raw("wrist")),
  };
}

/** True from the second look at the home page: the opening move plays once a visit. */
export const homeSeen = async () => (await cookies()).has(COOKIES.opened);

export async function readOrder(): Promise<Order | null> {
  return decodeOrder((await cookies()).get(COOKIES.order)?.value);
}
