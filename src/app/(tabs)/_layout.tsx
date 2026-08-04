import { Tabs } from 'expo-router';

import { TabBar } from '@/components/navigation/TabBar';

/**
 * The bar itself is fully custom — see `TabBar` for why the stock one had to
 * go. Screens are rendered edge to edge underneath it, so each one pads its
 * own scroll content with `useTabBarSpace`.
 */
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: 'transparent' },
        // 'shift' slides the outgoing screen a little against the incoming
        // one, so moving between tabs reads as lateral movement rather than a
        // hard cut. Spring rather than timing: the tab bar indicator is
        // sprung too, and the two have to feel like one gesture.
        animation: 'shift',
        transitionSpec: {
          animation: 'spring',
          config: { stiffness: 240, damping: 28, mass: 0.8 },
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="shop" options={{ title: 'Shop' }} />
      <Tabs.Screen name="search" options={{ title: 'Search' }} />
      <Tabs.Screen name="cart" options={{ title: 'Bag' }} />
      <Tabs.Screen name="account" options={{ title: 'Account' }} />
    </Tabs>
  );
}
