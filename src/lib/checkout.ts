/**
 * Checkout, via Shopify's Checkout Sheet Kit.
 *
 * Why the sheet and not a hand-built checkout: Banowi takes Cash on Delivery,
 * which is a *manual payment method* configured in the Shopify admin. Manual
 * methods only exist inside Shopify's own checkout — there is no Storefront API
 * for "place a COD order". The sheet renders the real checkout, so COD, the
 * PKR 150 flat shipping rate, discount codes and order confirmation emails all
 * behave exactly as they do on banowi.com.
 *
 * It is a native sheet, not a WebView we own, which also keeps us clear of
 * App Store guideline 4.2.
 */

import { useCallback, useEffect, useRef } from 'react';
import { useShopifyCheckoutSheet } from '@shopify/checkout-sheet-kit';
import type { CheckoutCompletedEvent, CheckoutException } from '@shopify/checkout-sheet-kit';

import { useCart } from '@/store/cart';
import { storage, StorageKeys } from '@/lib/storage';
import { WELCOME_DISCOUNT_CODE } from '@/lib/promotions';

type Handlers = {
  onCompleted?: (event: CheckoutCompletedEvent) => void;
  onError?: (error: CheckoutException) => void;
  onClose?: () => void;
};

export function useCheckout(handlers: Handlers = {}) {
  const sheet = useShopifyCheckoutSheet();
  const cart = useCart((s) => s.cart);
  const refresh = useCart((s) => s.refresh);
  const reset = useCart((s) => s.reset);

  // Handlers are re-created every render by callers; keep them in a ref so the
  // event subscriptions below don't tear down and re-add on each keystroke.
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const checkoutUrl = cart?.checkoutUrl ?? null;

  // Warm the checkout in the background so tapping "Checkout" opens instantly
  // instead of showing a blank sheet while the page loads. Meaningful on the
  // 3G/patchy-LTE connections most of this store's traffic uses.
  useEffect(() => {
    if (checkoutUrl) sheet.preload(checkoutUrl);
  }, [checkoutUrl, sheet]);

  useEffect(() => {
    // The kit types `addEventListener` with a union callback, so the event
    // parameter has to be annotated per event rather than inferred.
    const completed = sheet.addEventListener('completed', (event: CheckoutCompletedEvent) => {
      // Burn the welcome offer only if this order actually used it. Marking it
      // spent unconditionally meant a shopper whose cart never received the
      // code — or who was already ineligible — silently lost the offer on their
      // first order. Read before reset(), which clears the cart.
      const claimed =
        useCart
          .getState()
          .cart?.discountCodes.some((d) => d.code === WELCOME_DISCOUNT_CODE && d.applicable) ??
        false;

      // The cart is spent the moment an order is placed; reusing its ID would
      // 404 on the next add-to-bag.
      reset();

      if (claimed) storage.set(StorageKeys.welcomeDiscountUsed, true);
      handlersRef.current.onCompleted?.(event);
    });

    const failed = sheet.addEventListener('error', (error: CheckoutException) => {
      // An expired or already-completed checkout is recoverable: re-sync the
      // cart so the user sees current state rather than a dead button.
      void refresh();
      handlersRef.current.onError?.(error);
    });

    const closed = sheet.addEventListener('close', () => {
      // The buyer may have applied a discount or changed quantity inside the
      // sheet before backing out.
      void refresh();
      handlersRef.current.onClose?.();
    });

    return () => {
      completed?.remove();
      failed?.remove();
      closed?.remove();
    };
  }, [sheet, refresh, reset]);

  const openCheckout = useCallback(async () => {
    // Re-fetch first: stock or price may have moved since the bag was filled,
    // and presenting a stale checkout URL is how people end up ordering
    // something that went out of stock an hour ago.
    await refresh();
    const url = useCart.getState().cart?.checkoutUrl;
    if (url) sheet.present(url);
  }, [refresh, sheet]);

  return { openCheckout, canCheckout: Boolean(checkoutUrl && (cart?.totalQuantity ?? 0) > 0) };
}
