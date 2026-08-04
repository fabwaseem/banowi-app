/**
 * Synchronous key-value storage backed by MMKV.
 *
 * Sync matters here: the cart and theme rehydrate during the first render pass,
 * so there is no frame where the app shows an empty cart badge and then pops it
 * to "3". AsyncStorage cannot do that.
 *
 * Requires a development build — MMKV is a native module and will not run in
 * Expo Go. That is already true of Checkout Kit, so it costs us nothing.
 */

import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

// react-native-mmkv v4 is Nitro-based: `MMKV` is a type, instances come from
// the factory. (v3 and earlier used `new MMKV()`.)
export const storage = createMMKV({ id: 'banowi' });

/** Adapter so zustand's `persist` middleware can use MMKV. */
export const zustandStorage: StateStorage = {
  setItem: (name, value) => storage.set(name, value),
  getItem: (name) => storage.getString(name) ?? null,
  removeItem: (name) => void storage.remove(name),
};

export const StorageKeys = {
  cart: 'banowi.cart',
  wishlist: 'banowi.wishlist',
  themePreference: 'banowi.theme',
  recentSearches: 'banowi.recentSearches',
  recentlyViewed: 'banowi.recentlyViewed',
  /** Set once the app-exclusive welcome discount has been consumed. */
  welcomeDiscountUsed: 'banowi.welcomeDiscountUsed',
  onboardingSeen: 'banowi.onboardingSeen',
  pushNotifications: 'banowi.pushNotifications',
} as const;
