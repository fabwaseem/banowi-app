/**
 * Push notifications — device side.
 *
 * There is no sender yet: the backend that would actually deliver a push does
 * not exist. What this does is get the plumbing right so that when it lands,
 * every order already carries the token of the device that placed it.
 *
 * Three constraints from the README drive the shape of this file:
 *
 *  1. On Android 13+ the OS permission dialog does not appear until at least
 *     one notification channel exists. Channels are therefore registered
 *     *before* the prompt, not after.
 *  2. The prompt is only ever raised from a deliberate user action. You get
 *     one per install, and a denial can only be undone in system settings, so
 *     spending it on first launch is unrecoverable.
 *  3. Without customer accounts there is no way to map a device to an order,
 *     so the token rides along on the cart as a `_pushToken` attribute.
 *     Shopify carries cart attributes through to `note_attributes` on the
 *     order, where a webhook can read it.
 */

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import { zustandStorage, StorageKeys } from './storage';

/** Cart attribute key. Leading underscore hides it from the storefront UI. */
export const PUSH_TOKEN_ATTRIBUTE = '_pushToken';

const ANDROID_CHANNELS = [
  {
    id: 'orders',
    name: 'Order updates',
    description: 'Confirmation, dispatch and delivery of your orders.',
    importance: Notifications.AndroidImportance.HIGH,
  },
  {
    id: 'offers',
    name: 'Offers and deals',
    description: 'App-exclusive discounts and price drops.',
    importance: Notifications.AndroidImportance.DEFAULT,
  },
] as const;

/**
 * Must run before any permission request on Android 13+, or the system dialog
 * silently never appears and the request resolves as denied.
 */
async function registerChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Promise.all(
    ANDROID_CHANNELS.map((c) =>
      Notifications.setNotificationChannelAsync(c.id, {
        name: c.name,
        description: c.description,
        importance: c.importance,
      }),
    ),
  );
}

/**
 * EAS project id, which `getExpoPushTokenAsync` needs in a release build.
 * It is inferred in development but not once the app is built standalone.
 */
function projectId(): string | undefined {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId ??
    undefined
  );
}

type EnableResult =
  | { ok: true; token: string }
  | { ok: false; reason: 'denied' | 'unsupported' | 'error' };

/**
 * Registers channels, asks for permission, and resolves an Expo push token.
 *
 * Call only from a user action. Never throws — a failure here must not be able
 * to break the screen that offered the toggle.
 */
export async function enablePushNotifications(): Promise<EnableResult> {
  try {
    // Simulators and emulators cannot receive a real push token.
    if (!Constants.isDevice) return { ok: false, reason: 'unsupported' };

    await registerChannels();

    const existing = await Notifications.getPermissionsAsync();
    let granted = existing.granted;

    // Re-asking after a denial is a no-op the OS answers instantly, so only
    // prompt when the answer is still open.
    if (!granted && existing.canAskAgain) {
      const asked = await Notifications.requestPermissionsAsync();
      granted = asked.granted;
    }

    if (!granted) return { ok: false, reason: 'denied' };

    const { data } = await Notifications.getExpoPushTokenAsync({ projectId: projectId() });
    return { ok: true, token: data };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

type PushState = {
  /** What the shopper chose. Not the same as the OS permission state. */
  enabled: boolean;
  token: string | null;
  setEnabled: (enabled: boolean, token?: string | null) => void;
};

export const usePushNotifications = create<PushState>()(
  persist(
    (set) => ({
      enabled: false,
      token: null,
      setEnabled: (enabled, token) =>
        set({ enabled, token: enabled ? (token ?? null) : null }),
    }),
    {
      name: StorageKeys.pushNotifications,
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);

/**
 * Cart attributes for a new cart.
 *
 * Returns nothing when notifications are off, so a shopper who declined is
 * not silently tagged anyway.
 */
export function pushCartAttributes(): { key: string; value: string }[] {
  const { enabled, token } = usePushNotifications.getState();
  if (!enabled || !token) return [];
  return [{ key: PUSH_TOKEN_ATTRIBUTE, value: token }];
}
