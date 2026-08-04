/**
 * App-exclusive welcome discount.
 *
 * The offer that justifies the install: "download the app, get X% off your
 * first order." The code is a normal Shopify discount code, so it is honoured
 * inside the Checkout Kit sheet with no custom pricing logic anywhere.
 *
 * Enforcement is deliberately layered:
 *   - This module gates the *offer* per install (one-shot, local).
 *   - The Shopify discount itself must be configured with a usage limit of
 *     "one use per customer", which is what actually stops abuse. Local state
 *     is a UX affordance, not a security boundary — reinstalling the app clears
 *     it, and that is fine.
 */

import { useCallback, useSyncExternalStore } from 'react';

import { storage, StorageKeys } from './storage';

/**
 * Must match a real discount code in Shopify Admin > Discounts.
 * Override per build without touching source via EXPO_PUBLIC_WELCOME_DISCOUNT_CODE.
 */
export const WELCOME_DISCOUNT_CODE =
  process.env.EXPO_PUBLIC_WELCOME_DISCOUNT_CODE ?? 'APPWELCOME';

/** Display only — the real value lives in Shopify and wins at checkout. */
export const WELCOME_DISCOUNT_LABEL =
  process.env.EXPO_PUBLIC_WELCOME_DISCOUNT_LABEL ?? '10% off your first app order';

function subscribe(onChange: () => void) {
  const listener = storage.addOnValueChangedListener((key: string) => {
    if (key === StorageKeys.welcomeDiscountUsed) onChange();
  });
  return () => listener.remove();
}

function getSnapshot(): boolean {
  return storage.getBoolean(StorageKeys.welcomeDiscountUsed) ?? false;
}

/**
 * Whether the welcome offer should still be advertised.
 *
 * Flipped to "used" by the checkout `completed` event — see `lib/checkout.ts`.
 */
export function useWelcomeDiscount() {
  const used = useSyncExternalStore(subscribe, getSnapshot);

  const dismiss = useCallback(() => {
    storage.set(StorageKeys.welcomeDiscountUsed, true);
  }, []);

  return {
    isEligible: !used,
    code: WELCOME_DISCOUNT_CODE,
    label: WELCOME_DISCOUNT_LABEL,
    dismiss,
  };
}

/** Codes to attach when creating a cart, so the offer survives to checkout. */
export function initialDiscountCodes(): string[] {
  return getSnapshot() ? [] : [WELCOME_DISCOUNT_CODE];
}
