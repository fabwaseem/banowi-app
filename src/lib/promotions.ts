/**
 * App-exclusive welcome discount.
 *
 * The offer that justifies the install: "download the app, get something off
 * your first order." The code is a normal Shopify discount code, so it is
 * honoured inside the Checkout Kit sheet with no custom pricing logic anywhere.
 *
 * The offer is configured in two places and they must agree:
 *   - Shopify Admin > Discounts holds the *real* value. It is the authority;
 *     whatever it says is what the buyer actually pays.
 *   - The env vars below only drive the marketing copy shown in the app.
 * Changing the percentage in Shopify without updating `.env` means the banner
 * advertises the wrong number — it does not change what is charged.
 *
 * Enforcement is layered:
 *   - This module gates the *offer* per install (one-shot, local).
 *   - The Shopify discount must be set to "one use per customer", which is what
 *     actually stops abuse. Local state is a UX affordance, not a security
 *     boundary — reinstalling the app clears it, and that is fine.
 */

import { useCallback, useSyncExternalStore } from 'react';

import { storage, StorageKeys } from './storage';
import { formatMoney } from './format';

/** Percentage off, or a flat amount off. Whichever is configured is the one used. */
export type DiscountKind = 'percent' | 'amount';

/** Must match a real discount code in Shopify Admin > Discounts. */
export const WELCOME_DISCOUNT_CODE =
  process.env.EXPO_PUBLIC_WELCOME_DISCOUNT_CODE ?? 'APPWELCOME';

const KIND: DiscountKind =
  process.env.EXPO_PUBLIC_WELCOME_DISCOUNT_KIND === 'percent' ? 'percent' : 'amount';

const VALUE = Number(process.env.EXPO_PUBLIC_WELCOME_DISCOUNT_VALUE ?? '0');

const CURRENCY = process.env.EXPO_PUBLIC_STORE_CURRENCY ?? 'PKR';

/**
 * Human copy for the offer, derived from the config so there is one place to
 * change it. `EXPO_PUBLIC_WELCOME_DISCOUNT_LABEL` overrides it entirely when
 * you want bespoke wording.
 */
export function welcomeDiscountLabel(): string {
  const override = process.env.EXPO_PUBLIC_WELCOME_DISCOUNT_LABEL;
  if (override) return override;
  if (!Number.isFinite(VALUE) || VALUE <= 0) return 'A welcome gift on your first app order';

  const amount =
    KIND === 'percent'
      ? `${VALUE}%`
      : formatMoney({ amount: String(VALUE), currencyCode: CURRENCY });

  return `${amount} off your first app order`;
}

/** Whether the offer is configured well enough to advertise. */
export const isWelcomeDiscountConfigured = Boolean(
  WELCOME_DISCOUNT_CODE && Number.isFinite(VALUE) && VALUE > 0,
);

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
    isEligible: !used && isWelcomeDiscountConfigured,
    code: WELCOME_DISCOUNT_CODE,
    kind: KIND,
    value: VALUE,
    label: welcomeDiscountLabel(),
    dismiss,
  };
}

/** Codes to attach when creating a cart, so the offer survives to checkout. */
export function initialDiscountCodes(): string[] {
  if (!isWelcomeDiscountConfigured || getSnapshot()) return [];
  return [WELCOME_DISCOUNT_CODE];
}
