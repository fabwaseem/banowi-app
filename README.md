# Banowi — mobile app

Native Android/iOS app for [banowi.com](https://banowi.com), built on Expo +
the Shopify Storefront API, with checkout handed to Shopify's Checkout Kit.

Android-first: that is where this store's customers are, iOS costs $99/year, and
nothing in the codebase is Android-only when you want to turn iOS on.

## Architecture

```
Expo Router (file-based navigation)
  ├── Storefront API (GraphQL)  → catalogue, search, cart          src/lib/shopify/
  ├── Checkout Kit              → native checkout sheet            src/lib/checkout.ts
  ├── TanStack Query + MMKV     → cached, offline-capable reads    src/lib/query.ts
  └── Zustand + MMKV            → cart, theme preference           src/store/
```

**Why checkout is a sheet and not our own screens.** Banowi takes Cash on
Delivery, which is a *manual payment method* configured in the Shopify admin.
Manual methods only exist inside Shopify's checkout — there is no Storefront API
call that places a COD order. Checkout Kit presents the real checkout, so COD,
the flat shipping rate, discount codes and confirmation emails behave exactly as
they do on the website. It is also a native sheet rather than a WebView we own,
which keeps the app clear of App Store guideline 4.2.

## Setup

### 1. Create a Storefront API access token

In Shopify Admin → **Settings → Apps and sales channels → Develop apps → Create
an app** → name it `Banowi Mobile App` → **Configure Storefront API scopes** and
enable:

- `unauthenticated_read_product_listings`
- `unauthenticated_read_product_inventory`
- `unauthenticated_read_collection_listings`
- `unauthenticated_write_checkouts`
- `unauthenticated_read_checkouts`

Install the app and copy the **Storefront API access token**.

This token is public by design — it is scoped to unauthenticated reads and is
meant to ship inside client apps. Never put an **Admin** API token in this
project.

### 2. Configure the environment

```bash
cp .env.example .env
```

Fill in `EXPO_PUBLIC_SHOPIFY_STOREFRONT_TOKEN`. The domain is already set to
`tviuey-xk.myshopify.com`.

### 3. Create the welcome discount in Shopify

Admin → **Discounts → Create discount → Amount off order**:

- Code: `APPWELCOME` (must match `EXPO_PUBLIC_WELCOME_DISCOUNT_CODE`)
- Value: whatever you decide
- **Usage limits: limit to one use per customer** — this is what actually
  prevents abuse. The app's local one-shot flag is a UX affordance only, and
  reinstalling clears it.

### 4. Run it

MMKV and Checkout Kit are native modules, so **Expo Go will not work**. You need
a development build:

```bash
npx eas build --profile development --platform android
```

Install the resulting APK, then:

```bash
npx expo start --dev-client
```

## Project layout

| Path | Contents |
|------|----------|
| `src/app/` | Routes (expo-router). `(tabs)/` is the tab bar; `product/`, `collection/` are pushed screens. |
| `src/theme/` | Design tokens and the light/dark provider. Screens never use raw hex. Type is Outfit (headings) + Manrope (body), matching the storefront. |
| `src/components/ui/` | Primitives: Button, Text, Price, Skeleton, SectionHeader, ErrorState/EmptyState. |
| `src/components/commerce/` | ProductCard, FeatureCard, ProductGrid, CollectionSection (rail/grid/spotlight/banner), HeroCarousel, DealOfTheDay, RecentsRail. |
| `src/components/navigation/` | The custom floating tab bar and `useTabBarSpace`. |
| `src/lib/shopify/` | Client, GraphQL documents, typed API, React Query hooks. |
| `src/lib/checkout.ts` | Checkout Kit lifecycle. |
| `src/lib/promotions.ts` | App-exclusive welcome discount. |
| `src/store/cart.ts` | Cart state with optimistic quantity updates. |

## Push notifications

The device half is built (`src/lib/notifications.ts`). **Nothing sends a push
yet** — that still needs the backend. What exists now:

- Android channels (`orders`, `offers`) are registered *before* the permission
  request, because on Android 13+ the OS dialog never appears otherwise.
- Permission is only ever requested from the Settings toggle. One prompt per
  install, and a denial is only reversible in system settings, so it is never
  spent on launch.
- The Expo push token is stamped onto the cart as a `_pushToken` attribute, and
  Shopify carries that through to the order's `note_attributes` where a webhook
  can read it. `syncPushToken` in `src/store/cart.ts` also back-fills a cart
  that already existed when the shopper opted in, and strips the token again if
  they opt out.

To actually deliver: upload FCM credentials to EAS, then have the backend read
`note_attributes` off the order webhook and POST to Expo's push API.

## Not built yet

- **Customer accounts** — needs a Customer Account API client ID and an OAuth
  redirect configured in the Shopify admin (Headless channel). `expo-secure-store`
  is already installed to hold the refresh token. The Account tab states that no
  account is needed rather than showing a dead sign-in button.
- **Order tracking in-app** — blocked on the above. The Storefront API has no
  unauthenticated order lookup, so "Track an order" opens the website.

## Commands

```bash
npm run typecheck
```

```bash
npx expo export --platform android
```
