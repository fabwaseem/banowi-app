/**
 * Money and text formatting.
 *
 * Deliberately hand-rolled rather than `Intl.NumberFormat`: Hermes ships a
 * trimmed ICU, and PKR formatting varies by locale data in ways that made the
 * price on the product card disagree with the price in checkout. This always
 * matches how Shopify renders PKR on the storefront.
 */

import type { MoneyV2 } from './shopify/types';

const SYMBOLS: Record<string, string> = {
  PKR: 'Rs',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'AED',
  SAR: 'SAR',
};

/** Group into thousands: 1299456 -> "1,299,456". */
function group(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatMoney(
  money: MoneyV2 | null | undefined,
  opts: { showDecimals?: boolean } = {},
): string {
  if (!money) return '';
  const { amount, currencyCode } = money;
  const value = Number(amount);
  if (!Number.isFinite(value)) return '';

  const symbol = SYMBOLS[currencyCode] ?? currencyCode;

  // PKR prices are whole rupees in practice; trailing ".00" is visual noise on
  // a phone. Show decimals only when they carry information.
  const hasCents = Math.round(value * 100) % 100 !== 0;
  const showDecimals = opts.showDecimals ?? hasCents;

  const fixed = showDecimals ? value.toFixed(2) : Math.round(value).toString();
  const [intPart = '0', decPart] = fixed.split('.');

  return decPart ? `${symbol} ${group(intPart)}.${decPart}` : `${symbol} ${group(intPart)}`;
}

/** Percent saved, for the sale badge. Returns null when there is no real discount. */
export function discountPercent(
  price: MoneyV2 | null | undefined,
  compareAt: MoneyV2 | null | undefined,
): number | null {
  if (!price || !compareAt) return null;
  const now = Number(price.amount);
  const was = Number(compareAt.amount);
  if (!Number.isFinite(now) || !Number.isFinite(was) || was <= now) return null;
  const pct = Math.round(((was - now) / was) * 100);
  return pct >= 1 ? pct : null;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return count === 1 ? singular : plural;
}

/** Shopify returns HTML in `descriptionHtml`; this is for the plain-text preview. */
export function truncate(text: string, max: number): string {
  const clean = text.trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max).trimEnd()}…`;
}
