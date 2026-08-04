/**
 * Cart state.
 *
 * Shopify's Cart object is the source of truth — it computes line totals,
 * discounts and the checkout URL. We keep a local mirror so the bag renders
 * instantly on cold start, then reconcile in the background.
 *
 * Quantity changes are optimistic: the number moves the moment the user taps,
 * and rolls back if the server disagrees. Waiting ~400ms for a round trip on
 * every "+" tap is the difference between a native app and a website in a box.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import * as api from '@/lib/shopify/api';
import { ShopifyError } from '@/lib/shopify/client';
import { zustandStorage, StorageKeys } from '@/lib/storage';
import { initialDiscountCodes } from '@/lib/promotions';
import { pushCartAttributes, PUSH_TOKEN_ATTRIBUTE } from '@/lib/notifications';
import type { Cart, CartLine } from '@/lib/shopify/types';

type CartState = {
  cartId: string | null;
  cart: Cart | null;
  /** In-flight network work, for spinners on the checkout button. */
  isMutating: boolean;
  /**
   * Units added but not yet confirmed by Shopify. Folded into the badge count
   * so it reacts on tap instead of after the round trip.
   */
  pendingAddQuantity: number;
  /** Line IDs currently being changed, so only that row shows a pending state. */
  pendingLineIds: string[];
  error: string | null;

  addItem: (variantId: string, quantity?: number) => Promise<void>;
  setLineQuantity: (lineId: string, quantity: number) => Promise<void>;
  removeLine: (lineId: string) => Promise<void>;
  applyDiscount: (code: string) => Promise<void>;
  /** Re-fetch from Shopify. Call on app foreground and before checkout. */
  refresh: () => Promise<void>;
  /** Called after a successful checkout — the old cart is spent. */
  reset: () => void;
  clearError: () => void;
  /**
   * Stamps the push token onto an existing cart.
   *
   * `createCart` carries the token for carts opened after notifications were
   * enabled, but a shopper who fills a bag first and enables them second would
   * otherwise place an order with no token on it. Called when the toggle flips.
   */
  syncPushToken: () => Promise<void>;
};

/** Recompute the header badge locally so it never lags the visible rows. */
function totalQuantity(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

function message(err: unknown): string {
  if (err instanceof ShopifyError) return err.message;
  return 'Something went wrong. Please try again.';
}

/**
 * Make sure an eligible shopper's welcome code is actually on the cart.
 *
 * Discount codes can only be passed to `cartCreate`. Adding a line to an
 * existing cart does not touch them, so a cart created before the promotion
 * existed — or before this code shipped — never receives it and silently
 * charges full price. The bag is persisted across restarts and updates, so
 * that stale cart can outlive several releases.
 *
 * Runs on add and on refresh, and is a no-op once the code is present. Shopify
 * keeps a rejected code in `discountCodes` with `applicable: false`, so an
 * ineligible shopper is not re-asked on every call.
 *
 * Never throws: failing to attach a promotion must not block adding to the bag.
 */
async function withWelcomeDiscount(cart: Cart): Promise<Cart> {
  const wanted = initialDiscountCodes();
  if (wanted.length === 0) return cart;

  const existing = cart.discountCodes.map((d) => d.code);
  if (wanted.every((code) => existing.includes(code))) return cart;

  try {
    return await api.applyDiscountCodes({
      cartId: cart.id,
      codes: Array.from(new Set([...existing, ...wanted])),
    });
  } catch {
    return cart;
  }
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      cartId: null,
      cart: null,
      isMutating: false,
      pendingAddQuantity: 0,
      pendingLineIds: [],
      error: null,

      clearError: () => set({ error: null }),

      reset: () =>
        set({
          cartId: null,
          cart: null,
          pendingLineIds: [],
          pendingAddQuantity: 0,
          error: null,
        }),

      addItem: async (variantId, quantity = 1) => {
        // Bump the badge before the request goes out. Creating a cart is a
        // round trip to Shopify — on the mobile connections this store's
        // customers use that is several hundred milliseconds, long enough that
        // tapping "Add to bag" feels like it did nothing.
        //
        // Only the count is predicted, not a fake line. We do not know the
        // merchandise details from a variant ID alone, and inventing a
        // placeholder row would render wrong in the bag. `selectCartCount`
        // folds this delta in; every other view reads real server data.
        set((s) => ({
          pendingAddQuantity: s.pendingAddQuantity + quantity,
          isMutating: true,
          error: null,
        }));

        // Clears the delta in the same update that applies the real cart, so
        // the badge never briefly shows the server count *plus* the prediction.
        const settle = (patch: Partial<CartState>) =>
          set((s) => ({
            ...patch,
            pendingAddQuantity: Math.max(0, s.pendingAddQuantity - quantity),
            isMutating: false,
          }));

        try {
          const { cartId } = get();
          const cart = cartId
            ? await api.addCartLine({ cartId, variantId, quantity })
            : await api.createCart({
                variantId,
                quantity,
                discountCodes: initialDiscountCodes(),
                // Rides through to the order's note_attributes, which is how a
                // webhook will know which device to notify. Empty unless the
                // shopper turned notifications on.
                attributes: pushCartAttributes(),
              });
          settle({ cart: await withWelcomeDiscount(cart), cartId: cart.id });
        } catch (err) {
          // A cart that expired server-side surfaces here; start a fresh one
          // rather than trapping the user in a bag they can't add to.
          if (err instanceof ShopifyError && err.status === 404) {
            try {
              const cart = await api.createCart({
                variantId,
                quantity,
                discountCodes: initialDiscountCodes(),
                // Rides through to the order's note_attributes, which is how a
                // webhook will know which device to notify. Empty unless the
                // shopper turned notifications on.
                attributes: pushCartAttributes(),
              });
              settle({ cart, cartId: cart.id });
              return;
            } catch (retryErr) {
              settle({ error: message(retryErr) });
              return;
            }
          }
          // Dropping the delta here rolls the badge back to the true count.
          settle({ error: message(err) });
        }
      },

      setLineQuantity: async (lineId, quantity) => {
        const { cartId, cart } = get();
        if (!cartId || !cart) return;
        if (quantity < 1) return get().removeLine(lineId);

        const snapshot = cart;
        const optimistic: Cart = {
          ...cart,
          lines: cart.lines.map((l) => (l.id === lineId ? { ...l, quantity } : l)),
        };
        set({
          cart: { ...optimistic, totalQuantity: totalQuantity(optimistic.lines) },
          pendingLineIds: [...get().pendingLineIds, lineId],
          error: null,
        });

        try {
          const updated = await api.updateCartLine({ cartId, lineId, quantity });
          set({ cart: updated });
        } catch (err) {
          set({ cart: snapshot, error: message(err) });
        } finally {
          set({ pendingLineIds: get().pendingLineIds.filter((id) => id !== lineId) });
        }
      },

      removeLine: async (lineId) => {
        const { cartId, cart } = get();
        if (!cartId || !cart) return;

        const snapshot = cart;
        const remaining = cart.lines.filter((l) => l.id !== lineId);
        set({
          cart: { ...cart, lines: remaining, totalQuantity: totalQuantity(remaining) },
          pendingLineIds: [...get().pendingLineIds, lineId],
          error: null,
        });

        try {
          const updated = await api.removeCartLine({ cartId, lineId });
          set({ cart: updated });
        } catch (err) {
          set({ cart: snapshot, error: message(err) });
        } finally {
          set({ pendingLineIds: get().pendingLineIds.filter((id) => id !== lineId) });
        }
      },

      applyDiscount: async (code) => {
        const { cartId, cart } = get();
        if (!cartId) return;
        set({ isMutating: true, error: null });
        try {
          const existing = cart?.discountCodes.map((d) => d.code) ?? [];
          const codes = Array.from(new Set([...existing, code]));
          const updated = await api.applyDiscountCodes({ cartId, codes });
          set({ cart: updated });

          // Shopify accepts the mutation but flags unknown codes as inapplicable.
          const applied = updated.discountCodes.find((d) => d.code === code);
          if (applied && !applied.applicable) {
            set({ error: `Code ${code} can't be applied to this order.` });
          }
        } catch (err) {
          set({ error: message(err) });
        } finally {
          set({ isMutating: false });
        }
      },

      syncPushToken: async () => {
        const { cartId, cart } = get();
        if (!cartId) return;

        const wanted = pushCartAttributes();
        const existing = cart?.attributes ?? [];
        const current = existing.find((a) => a.key === PUSH_TOKEN_ATTRIBUTE)?.value ?? null;
        const next = wanted[0]?.value ?? null;
        if (current === next) return;

        // Preserve anything else already on the cart — this mutation replaces
        // the whole attribute list rather than merging into it.
        const others = existing.filter((a) => a.key !== PUSH_TOKEN_ATTRIBUTE);
        try {
          const updated = await api.updateCartAttributes({
            cartId,
            attributes: [...others, ...wanted],
          });
          set({ cart: updated });
        } catch {
          // Best effort. Failing to tag the cart must never surface as an
          // error on a settings screen.
        }
      },

      refresh: async () => {
        const { cartId } = get();
        if (!cartId) return;
        try {
          const cart = await api.fetchCart(cartId);
          // null means Shopify expired or already completed this cart.
          if (!cart) return get().reset();
          // Repairs carts that predate the promotion — see withWelcomeDiscount.
          set({ cart: await withWelcomeDiscount(cart) });
        } catch {
          // A failed background refresh keeps the cached cart. The user still
          // sees their bag; checkout will surface any real problem.
        }
      },
    }),
    {
      name: StorageKeys.cart,
      storage: createJSONStorage(() => zustandStorage),
      // Transient flags must not survive a restart, or the bag can come back
      // stuck in a spinner.
      partialize: (s) => ({ cartId: s.cartId, cart: s.cart }),
    },
  ),
);

/**
 * Badge count, including units still in flight.
 *
 * Every badge in the app must read this rather than `cart.totalQuantity`, or
 * the tab bar and the header will disagree for the length of a round trip.
 */
export const selectCartCount = (s: CartState) =>
  (s.cart?.totalQuantity ?? 0) + s.pendingAddQuantity;
